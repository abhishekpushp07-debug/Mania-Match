// Self-contained, loopback-only session test. Keep all clients alive for the
// entire run, play the distributed game locally, and send only completed wins.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { parseArgs } from 'node:util';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';

import { PAIR_COUNT } from '../legacy/engine.mjs';
import { createGameServer } from '../server.mjs';
import { auditWins } from './session-audit.mjs';
import { createPopulation } from './session-client.mjs';
import { createTransport } from './session-http.mjs';

const MAX_PLAYERS = 1_000_000;
const HTTP_LIMIT = 64;
const BATCH = 9600;
const round = n => Math.round(n * 100) / 100;

function options() {
  const { values } = parseArgs({
    options: { players: { type: 'string', default: '3000' }, seconds: { type: 'string' } },
  });
  const size = Number(values.players);
  if (!Number.isInteger(size) || size < 1 || size > MAX_PLAYERS) {
    throw new RangeError('Use --players between 1 and 1000000');
  }
  const seconds = values.seconds === undefined ? size * 120 / MAX_PLAYERS : Number(values.seconds);
  if (!(seconds > 0 && seconds <= 3600)) throw new RangeError('Use --seconds above 0 and at most 3600');
  return { size, seconds };
}

async function run({ size, seconds }) {
  const started = performance.now();
  const population = createPopulation(size);
  const initial = population.inspect();
  assert.equal(initial.active, size);
  assert.equal(initial.distinctPlayers, size);
  assert.equal(initial.moves, 0);
  assert.equal(initial.wins, 0);
  const setupMs = round(performance.now() - started);
  console.error(`Initialized ${size} active Link sessions in ${setupMs} ms`);
  const directory = await mkdtemp(join(tmpdir(), 'mania-sessions-'));
  const databasePath = join(directory, 'results.sqlite');
  let worker;
  let client;
  try {
    // The same production code path as npm start, with a temporary database.
    // Put it on a separate event loop from the client simulation.
    worker = new Worker(new URL(import.meta.url), { workerData: { databasePath } });
    const [port] = await once(worker, 'message');
    let failure;
    worker.on('error', error => { failure = error; });
    client = createTransport(port, HTTP_LIMIT);
    const sweeps = [];
    const start = performance.now();
    const duration = seconds * 1000;
    let maxLateMs = 0;
    for (let turn = 0; turn < PAIR_COUNT; turn++) {
      const sweepStart = performance.now();
      for (let first = 0; first < size; first += BATCH) {
        if (failure) throw failure;
        const last = Math.min(first + BATCH, size);
        const due = start + duration * (turn + first / size) / PAIR_COUNT;
        const remaining = due - performance.now();
        if (remaining > 0) await sleep(remaining);
        const wins = population.stepBatch(first, last);
        if (wins.length) await client.sendBatch(wins);
        // Track schedule debt separately from HTTP timing. Backpressure
        // delays the simulation instead of dropping moves to meet the clock.
        const deadline = start + duration * (turn + last / size) / PAIR_COUNT;
        maxLateMs = Math.max(maxLateMs, performance.now() - deadline);
      }
      const now = performance.now();
      sweeps.push({ turn: turn + 1, ms: round(now - sweepStart), elapsedMs: round(now - start) });
      console.error(`Turn ${turn + 1}/${PAIR_COUNT}: ${client.snapshot().posted} responses in ${round((now - start) / 1000)} s`);
    }
    const actualMs = performance.now() - start;
    const transport = client.snapshot();
    assert.equal(transport.posted, size);
    assert.equal(transport.errors, 0);
    assert.ok(transport.maxInFlight <= HTTP_LIMIT);
    client.close();
    client = null;
    const closed = once(worker, 'exit');
    worker.postMessage('close');
    const [code] = await closed;
    assert.equal(code, 0);
    worker = null;

    const final = population.inspect();
    assert.equal(final.active, size);
    assert.equal(final.distinctPlayers, size);
    assert.equal(final.moves, PAIR_COUNT * size);
    assert.equal(final.wins, size);
    const stored = auditWins(databasePath, size);
    assert.equal(stored.rows, size);
    assert.equal(stored.players, size);
    assert.equal(stored.levels, final.levels);
    const measuredMs = Math.max(duration, actualMs);
    return {
      scope: 'Synthetic Link sessions in memory, loopback HTTP, one local SQLite database',
      node: process.version, initial, final, setupMs, sweeps, stored, transport,
      targetSeconds: round(seconds), lastResponseSeconds: round(actualMs / 1000),
      maxBatchOverrunMs: round(maxLateMs), lateAtEndMs: round(Math.max(0, actualMs - duration)),
      effectiveWinsPerSecond: round(size * 1000 / measuredMs),
      peakRssMiB: round(process.resourceUsage().maxRSS / 1024),
      totalSeconds: round((performance.now() - started) / 1000),
    };
  } finally {
    client?.close();
    await worker?.terminate();
    await rm(directory, { recursive: true, force: true });
  }
}

if (isMainThread) {
  console.log(JSON.stringify(await run(options()), null, 2));
} else {
  const server = createGameServer({ databasePath: workerData.databasePath });
  await once(server.listen(0, '127.0.0.1'), 'listening');
  parentPort.postMessage(server.address().port);
  await once(parentPort, 'message');
  await new Promise(resolve => server.close(resolve));
  parentPort.close();
}
