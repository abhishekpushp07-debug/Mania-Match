import { deals } from '../public/deals.mjs';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { Agent, request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { parseArgs } from 'node:util';
import { createMatch, hintMatch, playMatch } from '../public/match-engine.mjs';
import { getGroups } from '../public/match-bank.mjs';
import { createGameServer } from '../server.mjs';

const topics = ['bollywood', 'cricket', 'politics'];
const levels = 1_000;
const boards = topics.length * levels;
const maxSeed = 4_294_967_294;
const maxMoves = 256;
const maxConcurrency = 64;
const round = n => Number(n.toFixed(2));

function positiveInteger(value, option, max) {
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n < 1 || n > max) {
    throw new RangeError(`Use --${option} between 1 and ${max}`);
  }
  return n;
}

function completedGame(index) {
  const topicIndex = index % topics.length;
  const topic = topics[topicIndex];
  // The coprime stride spreads smaller samples through the campaign.
  const number = Math.floor(index / topics.length) * 373 % levels + 1;
  const seed = index < boards ? deals[topic][number - 1][0] : index + 1;
  const player = `30000000-0000-4000-8000-${index.toString(16).padStart(12, '0')}`;
  const mode = `match:${topic}`;
  const moves = [];
  let state = createMatch(getGroups(topic, number), seed, number, true);
  while (state.status === 'playing' && moves.length < maxMoves) {
    const action = state.power && index % 2 === 0 ? { power: true } : hintMatch(state);
    assert.ok(action, `No hint for ${mode} level ${number}, seed ${seed}`);
    moves.push(action.power ? 'power' : [action.a, action.b]);
    state = playMatch(state, action).state;
  }
  assert.equal(state.status, 'won', `Could not complete ${mode} level ${number}, seed ${seed}`);
  assert.equal(state.stars, 3, `Expected a perfect win for ${mode} level ${number}, seed ${seed}`);
  return {
    body: JSON.stringify({ player, mode, number, seed, version: 5, moves }),
    win: { player, mode, number, score: state.score, stars: state.stars },
  };
}

async function submit(url, agent, signal, { body, win }) {
  const response = await new Promise((resolve, reject) => {
    const req = request(url, {
      agent, method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) },
      signal: AbortSignal.any([signal, AbortSignal.timeout(10_000)]),
    }, resolve);
    req.once('error', reject);
    req.end(body);
  });
  response.setEncoding('utf8');
  let text = '';
  for await (const chunk of response) text += chunk;
  assert.equal(response.statusCode, 200, `${win.mode} level ${win.number}: HTTP ${response.statusCode} ${text}`);
  assert.deepEqual(JSON.parse(text), { ...win, updated: true });
}

async function sendWins(url, games, concurrency, controller) {
  const agent = new Agent({ keepAlive: true, maxSockets: concurrency });
  const times = [];
  let next = 0;
  const started = performance.now();

  async function work() {
    try {
      while (next < games.length) {
        controller.signal.throwIfAborted();
        const game = games[next++];
        const requestStarted = performance.now();
        await submit(url, agent, controller.signal, game);
        times.push(performance.now() - requestStarted);
      }
    } catch (error) {
      controller.abort(error);
    }
  }

  try {
    await Promise.all(Array.from({ length: concurrency }, work));
    controller.signal.throwIfAborted();
    const seconds = (performance.now() - started) / 1_000;
    assert.equal(times.length, games.length);
    times.sort((a, b) => a - b);
    const percentile = fraction => round(times[Math.ceil(times.length * fraction) - 1]);
    return {
      requests: times.length, seconds: round(seconds), winsPerSecond: round(times.length / seconds),
      latencyMs: { p50: percentile(.50), p95: percentile(.95), p99: percentile(.99) },
    };
  } finally {
    agent.destroy();
  }
}

function verifyDatabase(filename, games) {
  const db = new DatabaseSync(filename, { readOnly: true });
  try {
    const rows = db.prepare('SELECT player, mode, number, score, stars FROM results ORDER BY player');
    let index = 0;
    for (const row of rows.iterate()) {
      assert.deepEqual({ ...row }, games[index++]?.win);
    }
    assert.equal(index, games.length);
    return index;
  } finally {
    db.close();
  }
}

async function run(players, concurrency) {
  const games = Array.from({ length: players }, (_, index) => completedGame(index));
  const directory = await mkdtemp(join(tmpdir(), 'mania-match-load-'));
  const filename = join(directory, 'results.sqlite');
  const controller = new AbortController();
  const stop = () => controller.abort(new Error('Match load test interrupted'));
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  try {
    const server = createGameServer({ databasePath: filename });
    let http;
    try {
      await once(server.listen(0, '127.0.0.1'), 'listening');
      const url = new URL(`http://127.0.0.1:${server.address().port}/api/results`);
      http = await sendWins(url, games, concurrency, controller);
    } finally {
      await new Promise(resolve => server.close(resolve));
    }
    return { runtime: process.version, scope: 'Loopback HTTP and temporary SQLite', players, concurrency,
      ...http, verifiedRows: verifyDatabase(filename, games) };
  } finally {
    process.off('SIGINT', stop);
    process.off('SIGTERM', stop);
    await rm(directory, { recursive: true, force: true });
  }
}

const { values } = parseArgs({
  options: {
    players: { type: 'string', default: String(boards) },
    concurrency: { type: 'string', default: String(maxConcurrency) },
  },
});
const players = positiveInteger(values.players, 'players', maxSeed);
const concurrency = Math.min(players, positiveInteger(values.concurrency, 'concurrency', maxConcurrency));
console.log(JSON.stringify(await run(players, concurrency), null, 2));
