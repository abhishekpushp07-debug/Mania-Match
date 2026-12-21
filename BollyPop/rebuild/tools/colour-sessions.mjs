// Runs isolated production HTTP servers and temporary SQLite databases on IPv4 loopback.
// Example: node tools/colour-sessions.mjs --players 1000000 > benchmarks/colour-sessions-1m.json
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { Agent, request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { createGameServer } from '../server.mjs';
import { auditShard, createPopulation, playerId, TEMPLATE_COUNT } from './colour-session-workload.mjs';

const HOST = '127.0.0.1';
const SHARDS = 3;
const SOCKETS_PER_SHARD = 32;
const MAX_PLAYERS = 1_000_000;
const MAX_MILLIS = 600_000;
const REQUEST_TIMEOUT_MS = 15_000;
const MAX_RESPONSE_BYTES = 4_096;
const LATENCY_BUCKETS_PER_MS = 10;
const round = value => Number(value.toFixed(2));

async function serve(databasePath) {
  const server = createGameServer({ databasePath });
  await once(server.listen(0, HOST), 'listening');
  const shutdown = once(parentPort, 'message');
  parentPort.postMessage(server.address().port);
  await shutdown;
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  parentPort.close();
}

function startShard(databasePath, controller) {
  const worker = new Worker(new URL(import.meta.url), { workerData: { databasePath } });
  const ready = once(worker, 'message', { signal: controller.signal }).then(([port]) => port);
  let stopping = false;
  const exit = new Promise(resolve => worker.once('exit', code => {
    if (code !== 0 || !stopping) controller.abort(new Error(`Unexpected server worker exit (${code})`));
    resolve(code);
  }));
  worker.on('error', error => controller.abort(error));
  return {
    ready,
    async stop() {
      stopping = true;
      worker.postMessage('shutdown');
      assert.equal(await exit, 0, 'Server worker shutdown failed');
    },
    terminate: () => worker.terminate(),
  };
}

function post(port, agent, index, { mode, number, seed, score, stars, moves }) {
  const player = playerId(index);
  const body = JSON.stringify({ player, mode, number, seed, version: 4, moves });
  return new Promise((resolve, reject) => {
    const req = request({
      host: HOST, port, agent, path: '/api/results', method: 'POST',
      headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(body) },
    }, response => {
      let data = '';
      response.setEncoding('utf8');
      response.on('data', chunk => {
        data += chunk;
        if (data.length > MAX_RESPONSE_BYTES) req.destroy(new Error('Oversized result response'));
      });
      response.once('error', reject);
      response.once('end', () => {
        try {
          assert.equal(response.statusCode, 200, `Player ${player}: HTTP ${response.statusCode} ${data}`);
          const saved = JSON.parse(data);
          if (saved.player !== player || saved.mode !== mode || saved.number !== number || saved.score !== score
              || saved.stars !== stars || saved.updated !== true) {
            throw new Error(`Unexpected HTTP result for ${player}: ${data}`);
          }
          resolve();
        } catch (error) {
          reject(error);
        }
      });
    });
    const timeout = setTimeout(() => req.destroy(new Error(`Timed out waiting for ${player}`)), REQUEST_TIMEOUT_MS);
    timeout.unref();
    req.once('error', reject);
    req.once('close', () => clearTimeout(timeout));
    req.end(body);
  });
}

async function playAndSubmit(size, population, ports, controller) {
  const { signal } = controller;
  const agents = ports.map(() => new Agent({
    keepAlive: true, maxSockets: SOCKETS_PER_SHARD, maxFreeSockets: SOCKETS_PER_SHARD,
  }));
  const histogram = new Uint32Array(REQUEST_TIMEOUT_MS * LATENCY_BUCKETS_PER_MS + 1);
  let posted = 0;
  let errors = 0;
  let inFlight = 0;
  let peakInFlight = 0;
  let maxLatency = 0;
  const shardPosts = ports.map(() => 0);
  const started = performance.now();
  const destroyAgents = () => { for (const agent of agents) agent.destroy(); };
  signal.addEventListener('abort', destroyAgents, { once: true });

  let previousPosts = 0;
  let previousAt = started;
  const progress = setInterval(() => {
    const now = performance.now();
    const rate = (posted - previousPosts) / ((now - previousAt) / 1000);
    const eta = rate ? `, ETA ${Math.ceil((size - posted) / rate)} s` : '';
    console.error(`Validated ${posted.toLocaleString()}/${size.toLocaleString()} HTTP wins in ${Math.floor((now - started) / 1000)} s${eta}`);
    previousPosts = posted;
    previousAt = now;
  }, 10_000);
  progress.unref();

  async function sendShardWins(port, shard) {
    const wins = population.advanceShard(shard, ports.length);
    async function sendLane() {
      while (!signal.aborted) {
        const { value: index, done } = wins.next();
        if (done) return;
        inFlight++;
        peakInFlight = Math.max(peakInFlight, inFlight);
        const sentAt = performance.now();
        try {
          await post(port, agents[shard], index, population.templateFor(index));
          const latency = performance.now() - sentAt;
          const bucket = Math.min(histogram.length - 1, Math.ceil(latency * LATENCY_BUCKETS_PER_MS));
          histogram[bucket]++;
          maxLatency = Math.max(maxLatency, latency);
          posted++;
          shardPosts[shard]++;
        } catch (error) {
          errors++;
          controller.abort(error);
        } finally {
          inFlight--;
        }
      }
    }
    await Promise.all(Array.from({ length: SOCKETS_PER_SHARD }, sendLane));
  }

  try {
    for (let turn = 0; turn < population.coverage.maxTurns; turn++) {
      signal.throwIfAborted();
      await Promise.all(ports.map(sendShardWins));
      signal.throwIfAborted();
    }
    assert.equal(posted, size);
    assert.equal(errors, 0);
    const seconds = (performance.now() - started) / 1000;
    assert.ok(peakInFlight <= ports.length * SOCKETS_PER_SHARD);
    function percentile(fraction) {
      const rank = Math.ceil(posted * fraction);
      let seen = 0;
      for (let bucket = 0; bucket < histogram.length; bucket++) {
        seen += histogram[bucket];
        if (seen >= rank) return Math.min(maxLatency, bucket / LATENCY_BUCKETS_PER_MS);
      }
      throw new Error('Missing HTTP latency samples');
    }
    return {
      posted, errors, peakInFlight, shardPosts, seconds: round(seconds), winsPerSecond: round(posted / seconds),
      latencyMs: { p50: round(percentile(0.50)), p95: round(percentile(0.95)), p99: round(percentile(0.99)), max: round(maxLatency) },
    };
  } finally {
    clearInterval(progress);
    signal.removeEventListener('abort', destroyAgents);
    destroyAgents();
  }
}

function playerCount() {
  const { values } = parseArgs({ options: { players: { type: 'string', default: String(TEMPLATE_COUNT) } } });
  const size = Number(values.players);
  if (!Number.isSafeInteger(size) || size < 1 || size > MAX_PLAYERS) {
    throw new RangeError(`Use --players between 1 and ${MAX_PLAYERS}`);
  }
  return size;
}

async function run(size) {
  const started = performance.now();
  const controller = new AbortController();
  const deadline = setTimeout(() => controller.abort(new Error('Rehearsal timed out after 600 seconds')), MAX_MILLIS);
  const stop = () => controller.abort(new Error('Rehearsal interrupted'));
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  let directory;
  const workers = [];
  try {
    const cpuMax = await readFile('/sys/fs/cgroup/cpu.max', 'utf8').catch(() => null);
    const population = createPopulation(size);
    const initial = population.inspect();
    assert.deepEqual(initial, { retained: size, distinctPlayers: size, playing: size, won: 0, moves: 0 });
    const setupSeconds = round((performance.now() - started) / 1000);
    console.error(`Initialized ${size.toLocaleString()} V7 players and ${population.coverage.templates.toLocaleString()} timelines in ${setupSeconds} s`);

    directory = await mkdtemp(join(tmpdir(), 'mania-colour-sessions-'));
    const paths = Array.from({ length: Math.min(SHARDS, size) }, (_, shard) => join(directory, `results-${shard}.sqlite`));
    for (const path of paths) workers.push(startShard(path, controller));
    const ports = await Promise.all(workers.map(worker => worker.ready));
    const http = await playAndSubmit(size, population, ports, controller);
    await Promise.all(workers.map(worker => worker.stop()));
    controller.signal.throwIfAborted();

    const final = population.inspect();
    assert.equal(final.retained, size);
    assert.equal(final.playing, 0);
    assert.equal(final.won, size);

    console.error(`Validated all ${http.posted.toLocaleString()} HTTP wins in ${http.seconds} s. Auditing closed SQLite shards.`);
    const auditStarted = performance.now();
    const audits = paths.map((path, shard) => auditShard(path, shard, paths.length, size, population.templateFor));
    const stored = {
      rows: audits.reduce((total, audit) => total + audit.rows, 0),
      distinctPlayers: size,
      distinctLevels: new Set(audits.flatMap(({ levels }) => [...levels])).size,
      score: audits.reduce((total, audit) => total + audit.score, 0),
      stars: audits.reduce((total, audit) => total + audit.stars, 0),
      rowsByShard: audits.map(({ rows }) => rows),
      integrityChecks: audits.length,
      seconds: round((performance.now() - auditStarted) / 1000),
    };
    assert.equal(stored.rows, size);
    assert.equal(stored.distinctLevels, population.coverage.templates);
    assert.deepEqual(stored.rowsByShard, http.shardPosts);

    return {
      scope: 'Local synthetic V7 colour-game sessions with loopback HTTP to the production server and temporary SQLite shards.',
      method: 'All virtual players start together and advance one legal move per logical sweep using independent cursors into shared immutable client board timelines. Each win is sent exactly once and independently replayed by the production API. Every response and every stored result are checked.',
      limits: 'One representative seed and solved path per topic and level. HTTP connections are bounded and reused. No human pacing, device rendering, remote network, deployment, or shared production database is exercised.',
      node: process.version,
      environment: { platform: process.platform, architecture: process.arch, cgroupCpuMax: cpuMax?.trim() ?? null },
      players: size,
      serverWorkers: paths.length,
      httpConcurrencyLimit: paths.length * SOCKETS_PER_SHARD,
      coverage: population.coverage,
      initial,
      final,
      setupSeconds,
      http,
      stored,
      peakRssMiB: round(process.resourceUsage().maxRSS / 1024),
      totalSeconds: round((performance.now() - started) / 1000),
    };
  } finally {
    clearTimeout(deadline);
    process.off('SIGINT', stop);
    process.off('SIGTERM', stop);
    await Promise.allSettled(workers.map(worker => worker.terminate()));
    if (directory) await rm(directory, { recursive: true, force: true });
  }
}

if (isMainThread) {
  const result = await run(playerCount());
  console.log(JSON.stringify(result, null, 2));
} else {
  await serve(workerData.databasePath);
}
