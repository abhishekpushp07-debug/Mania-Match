import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { createMatch, hintMatch, playMatch } from '../public/match-engine.mjs';
import { getGroups } from '../public/match-bank.mjs';
import { createGameServer } from '../server.mjs';

const MODES = ['bollywood', 'cricket', 'politics'];
const CONCURRENCY_STAGES = [1, 8, 32, 64];
const REQUESTS_PER_WORKER = 60;
const REQUEST_TIMEOUT_MS = 5_000;
const ASSET_PATHS = [
  '/',
  '/styles.css',
  '/dew.css',
  '/match.css',
  '/journey.css',
  '/journey.mjs',
  '/petal.svg',
  '/app.mjs',
  '/match.mjs',
  '/match-engine.mjs',
  "/burst.mjs", "/sound.mjs", "/drag.mjs", "/round-replay.mjs", "/colour-v1.mjs", "/colour-v2.mjs", "/current.mjs",
  '/match-bank.mjs',
  '/submit.mjs',
  '/pwa.mjs',
  '/icon.svg',
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/sw.js',
];

function completedGame(topic, number, mistakes) {
  const seed = number + 1;
  let state = createMatch(getGroups(topic, number), seed, number);
  const moves = [];
  // Include real life losses. Choose legal setup slides that cannot grow
  // a cluster. The transcript sent over HTTP contains every slide.
  while (state.status === 'playing' && moves.length < 256) {
    let action = hintMatch(state);
    if (5 - state.lives < mistakes) {
      outer: for (const [a, tile] of state.cells.entries()) {
        if (!tile) continue;
        for (const b of [a + 1, a - 1, a + 5, a - 5]) {
          const next = playMatch(state, { a, b }).state;
          if (next.lives < state.lives || next.movesLeft < state.movesLeft) {
            action = { a, b };
            break outer;
          }
        }
      }
    }
    const { a, b } = action;
    moves.push([a, b]);
    state = playMatch(state, action).state;
  }
  if (state.lives !== 5 - mistakes) throw new Error('Unexpected life count');
  if (state.status !== 'won') throw new Error(`Could not complete ${topic} level ${number}`);
  return { mode: 'match:' + topic, number, moves, score: state.score, stars: state.stars, seed, version: 4 };
}

const GAME_TEMPLATES = Array.from({ length: 300 }, (_, index) => {
  const mistakes = index % 10 === 0 ? 2 : index % 10 < 4 ? 1 : 0;
  const number = ((index * 373) % 1_000) + 1;
  return completedGame(MODES[index % MODES.length], number, mistakes);
});

function newResult(game) {
  const { mode, number, moves, seed, version } = game;
  return { player: randomUUID(), mode, number, moves, seed, version };
}

async function getAsset(base, path, signal) {
  const response = await fetch(`${base}${path}`, {
    redirect: 'error',
    signal: AbortSignal.any([signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)]),
  });
  const bytes = (await response.arrayBuffer()).byteLength;
  const expected = Number(response.headers.get('content-length'));
  if (response.status !== 200 || !bytes || bytes !== expected) {
    throw new Error(`GET ${path} returned HTTP ${response.status} with ${bytes} bytes (expected ${expected})`);
  }
}

async function postResult(base, result, signal) {
  const response = await fetch(`${base}/api/results`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(result),
    redirect: 'error',
    signal: AbortSignal.any([signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)]),
  });
  if (response.status !== 200) {
    await response.arrayBuffer();
    throw new Error(`POST /api/results returned HTTP ${response.status}`);
  }
  return response.json();
}

function checkGameResult(body, result, game) {
  if (body.player !== result.player || body.mode !== game.mode || body.number !== game.number
      || body.score !== game.score || body.stars !== game.stars) {
    throw new Error(`POST /api/results returned an unexpected result for ${game.mode} ${game.number}`);
  }
}

async function checkIdempotency(base, signal) {
  for (const mode of MODES) {
    const game = completedGame(mode, 1, 1);
    const result = newResult(game);
    const replies = await Promise.all([
      postResult(base, result, signal),
      postResult(base, result, signal),
    ]);
    for (const reply of replies) checkGameResult(reply, result, game);
    const updates = replies.map(reply => reply.updated);
    if (!updates.includes(true) || !updates.includes(false)) {
      throw new Error(`Expected one stored result from concurrent retries for ${mode}`);
    }
    const retry = await postResult(base, result, signal);
    checkGameResult(retry, result, game);
    if (retry.updated !== false) throw new Error(`Expected no update from a later retry for ${mode}`);
  }
}

async function runStage(base, workers, signal) {
  const count = workers * REQUESTS_PER_WORKER;
  const assetTimes = [];
  const resultTimes = [];
  const errorExamples = [];
  const start = performance.now();
  let next = 0;
  let errors = 0;

  async function runWorker() {
    while (!signal.aborted && next < count) {
      const index = next++;
      const requestStart = performance.now();
      try {
        if (index % 5 === 0) {
          const game = GAME_TEMPLATES[(index / 5) % GAME_TEMPLATES.length];
          const result = newResult(game);
          const body = await postResult(base, result, signal);
          checkGameResult(body, result, game);
          if (body.updated !== true) throw new Error('Expected a new result to be stored');
          resultTimes.push(performance.now() - requestStart);
        } else {
          const assetIndex = index - Math.floor(index / 5) - 1;
          await getAsset(base, ASSET_PATHS[assetIndex % ASSET_PATHS.length], signal);
          assetTimes.push(performance.now() - requestStart);
        }
      } catch (error) {
        errors++;
        if (errorExamples.length < 3) errorExamples.push(error.message);
      }
    }
  }

  await Promise.all(Array.from({ length: workers }, runWorker));
  signal.throwIfAborted();
  const seconds = (performance.now() - start) / 1_000;
  console.log(`${String(workers).padStart(2)} concurrent | ${count} requests | ${(count / seconds).toFixed(0)} req/s | ${errors} errors`);
  console.log(`  GET   ${percentiles(assetTimes)}`);
  console.log(`  POST  ${percentiles(resultTimes)}`);
  for (const error of errorExamples) console.error(`  ${error}`);
  if (errors) throw new Error(`Load test failed at concurrency ${workers}`);
}

function percentiles(times) {
  if (!times.length) return 'no successful requests';
  times.sort((a, b) => a - b);
  const value = fraction => times[Math.ceil(fraction * times.length) - 1].toFixed(1);
  return `p50 ${value(0.50)} ms | p95 ${value(0.95)} ms | p99 ${value(0.99)} ms | n=${times.length}`;
}

async function main() {
  const directory = await mkdtemp(join(tmpdir(), 'mania-match-load-'));
  const controller = new AbortController();
  const stop = () => controller.abort(new Error('Load test interrupted'));
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);

  let server;
  try {
    server = createGameServer({ databasePath: join(directory, 'results.sqlite') });
    await once(server.listen(0, '127.0.0.1'), 'listening');
    const base = `http://127.0.0.1:${server.address().port}`;
    console.log(`Mania Match local load test (${process.version}, SQLite, ${ASSET_PATHS.length} assets)`);
    console.log('Mix is 80% assets and 20% completed-game submissions.');
    for (const path of ASSET_PATHS) await getAsset(base, path, controller.signal);
    await checkIdempotency(base, controller.signal);
    console.log('Concurrent and sequential retries passed in all three modes.');
    for (const workers of CONCURRENCY_STAGES) await runStage(base, workers, controller.signal);
  } finally {
    if (server) {
      // A client can finish reading just before the server's streaming
      // pipeline emits finish. Let Node drain active responses on shutdown.
      await new Promise(resolve => server.close(resolve));
    }
    process.off('SIGINT', stop);
    process.off('SIGTERM', stop);
    await rm(directory, { recursive: true, force: true });
  }
}

try {
  await main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
