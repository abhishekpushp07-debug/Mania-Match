import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createGame, play, replay } from '../legacy/engine.mjs';
import { getLevel } from '../legacy/levels.mjs';
import { createGameServer } from '../server.mjs';
import { createDynamoResultsStore } from '../server/dynamo.mjs';
import { createLambdaHandler } from '../server/lambda.mjs';
import { MAX_REQUEST_BYTES } from '../server/results.mjs';
import { openResultsStore } from '../server/sqlite.mjs';

async function listen(databasePath = ':memory:', publicDirectory) {
  const server = createGameServer({ databasePath, publicDirectory });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return {
    base: `http://127.0.0.1:${server.address().port}`,
    close() {
      return new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    },
  };
}

function win({ player = randomUUID(), mode = 'history', number = 1000, mistake = false } = {}) {
  const level = getLevel(mode, number);
  let board = createGame(level);
  const moves = [];
  if (mistake) {
    const other = board.cards.findIndex((card) => card.pair !== board.cards[0].pair && card.pair >= 0);
    moves.push([0, other]);
    board = play(board, ...moves[0]);
  }
  const first = new Map();
  for (const [index, card] of board.cards.entries()) {
    if (card.cleared || card.pair < 0) continue;
    if (first.has(card.pair)) moves.push([first.get(card.pair), index]);
    else first.set(card.pair, index);
  }
  assert.equal(replay(level, moves).status, 'won');
  return { player, mode, number, moves };
}

function submit(base, input) {
  return fetch(`${base}/api/results`, {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: typeof input === 'string' ? input : JSON.stringify(input),
  });
}

test('serves health, static content, and service-worker metadata', async (t) => {
  const { base, close } = await listen();
  t.after(close);
  const health = await fetch(`${base}/health`);
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { ok: true });

  const index = await fetch(base);
  assert.equal(index.status, 200);
  assert.match(index.headers.get('content-type'), /^text\/html/);
  assert.equal(index.headers.get('cache-control'), 'no-cache');
  assert.match(await index.text(), /BollyPop/);

  const module = await fetch(`${base}/match-engine.mjs`, { method: 'HEAD' });
  assert.equal(module.status, 200);
  assert.match(module.headers.get('content-type'), /^text\/javascript/);
  assert.equal(await module.text(), '');

  const icon = await fetch(`${base}/icon.svg`);
  assert.equal(icon.status, 200);
  assert.equal(icon.headers.get('content-type'), 'image/svg+xml');
  await icon.text();
});

test('serves versioned assets without exposing files outside the public directory', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'mania-static-'));
  const asset = 'app.1234567890abcdef.mjs';
  await writeFile(join(directory, asset), 'export default 42;');
  await writeFile(join(directory, 'sw.js'), 'self.addEventListener("fetch", () => {});');
  await symlink(import.meta.filename, join(directory, 'escape.txt'));
  const { base, close } = await listen(':memory:', directory);
  t.after(async () => {
    await close();
    await rm(directory, { recursive: true, force: true });
  });
  const versioned = await fetch(`${base}/${asset}`);
  assert.equal(versioned.status, 200);
  assert.equal(versioned.headers.get('cache-control'), 'public, max-age=31536000, immutable');
  assert.equal(await versioned.text(), 'export default 42;');
  const worker = await fetch(`${base}/sw.js`);
  assert.equal(worker.status, 200);
  assert.equal(worker.headers.get('cache-control'), 'no-cache');
  assert.match(worker.headers.get('content-type'), /^text\/javascript/);
  await worker.text();
  const escape = await fetch(`${base}/escape.txt`);
  assert.equal(escape.status, 404);
  await escape.text();
});

test('replays moves and stores only the best win through restarts', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'mania-results-'));
  const filename = join(directory, 'results.sqlite');
  const player = randomUUID();
  const poor = win({ player, mistake: true });
  const perfect = win({ player });
  let running = await listen(filename);
  t.after(async () => {
    if (running) await running.close();
    await rm(directory, { recursive: true, force: true });
  });

  let result = await submit(running.base, poor);
  assert.equal(result.status, 200);
  assert.deepEqual(await result.json(), {
    player, mode: 'history', number: 1000, score: 800, stars: 2, updated: true,
  });

  const competing = await Promise.all(Array.from({ length: 8 }, async () => {
    const response = await submit(running.base, { ...perfect, player: player.toUpperCase(), score: 99999, stars: 999 });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    return response.json();
  }));
  assert.equal(competing.filter((response) => response.updated).length, 1);
  for (const entry of competing) {
    assert.equal(entry.player, player);
    assert.equal(entry.score, 1200);
    assert.equal(entry.stars, 3);
  }

  await running.close();
  running = null;
  running = await listen(filename);
  result = await submit(running.base, poor);
  assert.equal(result.status, 200);
  assert.deepEqual(await result.json(), {
    player, mode: 'history', number: 1000, score: 1200, stars: 3, updated: false,
  });
});

test('rejects invalid, incomplete, and oversized submissions', async (t) => {
  const { base, close } = await listen();
  t.after(close);
  const input = win();
  for (const [payload, status] of [
    ['{', 400],
    [{ ...input, player: 'anon' }, 400],
    [{ ...input, mode: 'football' }, 400],
    [{ ...input, number: 1001 }, 400],
    [{ ...input, moves: [[-1, 4]] }, 400],
    [{ ...input, moves: [[12, 4]] }, 422],
    [{ ...input, moves: [] }, 422],
    ['x'.repeat(MAX_REQUEST_BYTES + 1), 413],
  ]) {
    const result = await submit(base, payload);
    assert.equal(result.status, status, JSON.stringify(payload).slice(0, 120));
    assert.equal(typeof (await result.json()).error, 'string');
  }

  const wrongMethod = await fetch(`${base}/api/results`);
  assert.equal(wrongMethod.status, 405);
  assert.equal(wrongMethod.headers.get('allow'), 'POST');
  await wrongMethod.text();
  const wrongMedia = await fetch(`${base}/api/results`, { method: 'POST', body: JSON.stringify(input) });
  assert.equal(wrongMedia.status, 415);
  await wrongMedia.text();

  const chunkedStatus = await new Promise((resolve, reject) => {
    const stream = request(`${base}/api/results`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'transfer-encoding': 'chunked' },
    }, (response) => {
      response.resume();
      response.once('end', () => resolve(response.statusCode));
    });
    stream.on('error', reject);
    stream.write('x'.repeat(MAX_REQUEST_BYTES));
    stream.end('x');
  });
  assert.equal(chunkedStatus, 413);
});

test('Lambda accepts API Gateway HTTP events with the local API contract', async () => {
  const store = openResultsStore(':memory:');
  try {
    const handler = createLambdaHandler(store);
    const input = win({ mode: 'cricket', number: 1 });
    const event = {
      rawPath: '/api/results', requestContext: { http: { method: 'POST' } },
      headers: { 'content-type': 'application/json' },
      body: Buffer.from(JSON.stringify(input)).toString('base64'), isBase64Encoded: true,
    };
    const created = await handler(event);
    assert.equal(created.statusCode, 200);
    assert.deepEqual(JSON.parse(created.body), {
      player: input.player, mode: input.mode, number: input.number, score: 1200, stars: 3, updated: true,
    });
    const repeated = await handler(event);
    assert.equal(repeated.statusCode, 200);
    assert.equal(JSON.parse(repeated.body).updated, false);
    const oversized = await handler({ ...event, body: Buffer.alloc(MAX_REQUEST_BYTES + 1).toString('base64') });
    assert.equal(oversized.statusCode, 413);
  } finally {
    store.close();
  }
});

test('DynamoDB uses an atomic conditional write and returns the existing best on duplicates', async () => {
  const calls = [];
  const duplicate = Object.assign(new Error(), {
    name: 'ConditionalCheckFailedException', Item: { score: { N: '1200' }, stars: { N: '3' } },
  });
  const simulatedFailure = new Error('Store unavailable');
  class UpdateItemCommand {
    constructor(input) {
      this.input = input;
    }
  }
  const store = createDynamoResultsStore({
    tableName: 'results', UpdateItemCommand,
    client: {
      async send(command) {
        calls.push(command.input);
        if (calls.length === 2) throw duplicate;
        if (calls.length === 3) throw simulatedFailure;
      },
    },
  });
  const player = randomUUID();
  const input = { player, mode: 'bollywood', number: 12, score: 800, stars: 2 };
  assert.deepEqual(await store.saveBest(input), { score: 800, stars: 2, updated: true });
  assert.deepEqual(await store.saveBest(input), { score: 1200, stars: 3, updated: false });
  await assert.rejects(store.saveBest(input), simulatedFailure);
  assert.equal(calls[0].TableName, 'results');
  assert.deepEqual(calls[0].Key, { player: { S: player }, level: { S: 'bollywood#12' } });
  assert.match(calls[0].ConditionExpression, /#score < :score.*#stars < :stars/);
  assert.equal(calls[0].ReturnValuesOnConditionCheckFailure, 'ALL_OLD');
});
