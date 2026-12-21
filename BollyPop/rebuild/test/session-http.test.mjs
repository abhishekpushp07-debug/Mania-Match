import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createGame } from '../legacy/engine.mjs';
import { getLevel } from '../legacy/levels.mjs';
import { createGameServer } from '../server.mjs';
import { createTransport } from '../tools/session-http.mjs';

function perfectResult(mode, number) {
  const { cards } = createGame(getLevel(mode, number));
  const firstCards = new Map();
  const moves = [];
  for (const [index, card] of cards.entries()) {
    if (card.pair < 0) continue;
    if (firstCards.has(card.pair)) moves.push([firstCards.get(card.pair), index]);
    else firstCards.set(card.pair, index);
  }
  return { player: randomUUID(), mode, number, moves };
}

test('session transport reuses a bounded socket pool and drains active requests on failure', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'mania-session-http-'));
  const server = createGameServer({ databasePath: join(directory, 'results.sqlite') });
  let transport;
  t.after(async () => {
    transport?.close();
    await new Promise((resolve) => server.close(resolve));
    await rm(directory, { recursive: true, force: true });
  });

  let sockets = 0;
  server.on('connection', () => sockets++);
  await once(server.listen(0, '127.0.0.1'), 'listening');
  const concurrency = 3;
  transport = createTransport(server.address().port, concurrency);
  assert.deepEqual(transport.snapshot(), {
    posted: 0, errors: 0, maxInFlight: 0, p50Ms: 0, p95Ms: 0, p99Ms: 0, maxMs: 0,
  });

  const modes = ['bollywood', 'cricket', 'history'];
  const results = Array.from({ length: 12 }, (_, index) => perfectResult(modes[index % modes.length], index + 1));
  results[0].player = results[0].player.toUpperCase();
  await transport.sendBatch(results);
  assert.equal(sockets, concurrency);
  const first = transport.snapshot();
  assert.equal(first.posted, results.length);
  assert.equal(first.errors, 0);
  assert.equal(first.maxInFlight, concurrency);
  assert.ok(0 < first.p50Ms && first.p50Ms <= first.p95Ms && first.p95Ms <= first.p99Ms && first.p99Ms <= first.maxMs);

  await assert.rejects(transport.sendBatch([
    results[0], perfectResult('history', 300), perfectResult('cricket', 73),
  ]), /returned an unexpected result/);
  assert.equal(transport.snapshot().posted, results.length + 2);
  assert.equal(transport.snapshot().errors, 1);

  const invalid = { ...perfectResult('history', 42), moves: [] };
  await assert.rejects(transport.sendBatch([invalid]), /returned HTTP 422/);
  await transport.sendBatch([perfectResult('bollywood', 1000)]);
  assert.equal(transport.snapshot().posted, results.length + 3);
  assert.equal(transport.snapshot().errors, 2);
  assert.equal(sockets, concurrency);

  transport.close();
  await assert.rejects(transport.sendBatch([]), /transport is closed/);
});
