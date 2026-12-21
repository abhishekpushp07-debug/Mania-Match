import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { createMatch, hintMatch, playMatch, slideTarget } from '../public/match-engine.mjs';
import { getGroups } from '../public/match-bank.mjs';
import { createPopulation, playerId, TEMPLATE_COUNT } from './colour-session-workload.mjs';

const directions = ['left', 'up', 'right', 'down'];
const templateCount = 300;
const warmupCount = 900;

function noProgressSlide(state) {
  for (const [a, tile] of state.cells.entries()) {
    if (!tile) continue;
    for (const b of [a + 1, a - 1, a + 5, a - 5]) {
      if (state.cells[b] !== null || slideTarget(state, a, b) !== b) continue;
      const action = { a, b };
      const { state: next } = playMatch(state, action);
      if (next.lives < state.lives || next.movesLeft < state.movesLeft) return action;
    }
  }
}

function swipe(state, index) {
  for (let offset = 0; offset < directions.length; offset++) {
    const action = { direction: directions[(index + offset) % directions.length] };
    if (playMatch(state, action).state !== state) return action;
  }
}

function mixedGame(index, { mode, number }) {
  // Distinct, high and low unsigned seeds, outside the shipped template set.
  const seed = Math.imul(index + 1, 0x9e3779b1) >>> 0;
  assert.ok(seed > TEMPLATE_COUNT && seed < 0xffffffff);
  let state = createMatch(getGroups(mode.slice(6), number), seed, number);
  const moves = [];
  while (state.status === 'playing' && moves.length < 256) {
    const action = (index % 16 === 0 && state.lives === 5 ? noProgressSlide(state) : undefined)
      ?? (state.power && index % 4 !== 0 ? { power: true } : undefined)
      ?? (!moves.length && index % 3 !== 0 ? swipe(state, (seed >>> 16) % directions.length) : undefined)
      ?? hintMatch(state, (seed >>> (moves.length % 24)) % 25);
    assert.ok(action, `No legal move for ${mode}/${number} seed ${seed}`);
    if ('a' in action) {
      assert.equal(state.cells[action.b], null);
      assert.equal(slideTarget(state, action.a, action.b), action.b);
    }
    const next = playMatch(state, action).state;
    assert.equal(next.moves, state.moves + 1);
    moves.push(action.direction ?? (action.power ? 'power' : [action.a, action.b]));
    state = next;
  }
  assert.equal(state.status, 'won', `Did not win ${mode}/${number} seed ${seed}`);
  return { mode, number, seed, moves, score: state.score, stars: state.stars };
}

function submitted(game, index) {
  const { mode, number, seed, moves, score, stars } = game;
  const player = playerId(index);
  const body = JSON.stringify({ player, mode, number, seed, version: 4, moves });
  return { body, expected: { player, mode, number, score, stars } };
}

function coverage(games) {
  const boards = new Set();
  const paths = new Set();
  const seeds = new Set();
  let powers = 0, swipes = 0, slides = 0, roundsWithLifeLoss = 0;
  for (const { seed, mode, number, moves, stars } of games) {
    boards.add(`${mode}/${number}`);
    paths.add(JSON.stringify([mode, number, seed, moves]));
    seeds.add(seed);
    if (stars < 3) roundsWithLifeLoss++;
    for (const move of moves) {
      if (move === 'power') powers++;
      else if (directions.includes(move)) swipes++;
      else slides++;
    }
  }
  return { levels: boards.size, paths: paths.size, seeds: seeds.size, powers, swipes, slides, roundsWithLifeLoss };
}

const rounded = value => Number(value.toFixed(3));

async function measure(recordResult, requests) {
  const writes = [];
  const store = {
    saveBest(result) {
      writes.push(result);
      return { score: result.score, stars: result.stars, updated: true };
    },
  };
  const replies = new Array(requests.length);
  const times = new Float64Array(requests.length);
  const cpuStarted = process.cpuUsage();
  const started = performance.now();
  for (let i = 0; i < requests.length; i++) {
    const requestStarted = performance.now();
    replies[i] = await recordResult(requests[i].body, store);
    times[i] = performance.now() - requestStarted;
  }
  const wallMs = performance.now() - started;
  const cpu = process.cpuUsage(cpuStarted);
  assert.equal(writes.length, requests.length);
  for (const [index, { expected }] of requests.entries()) {
    assert.equal(replies[index].status, 200, replies[index].body);
    assert.deepEqual(writes[index], expected);
    assert.deepEqual(JSON.parse(replies[index].body), { ...expected, updated: true });
  }
  times.sort();
  const percentile = fraction => rounded(times[Math.ceil(times.length * fraction) - 1] * 1000);
  return {
    verifiedResults: requests.length,
    wallMs: rounded(wallMs),
    meanWallUsPerResult: rounded(wallMs * 1000 / requests.length),
    meanProcessCpuUsPerResult: rounded((cpu.user + cpu.system) / requests.length),
    wallUs: { p50: percentile(.5), p95: percentile(.95), p99: percentile(.99) },
  };
}

function prepareFixtures(count) {
  const population = createPopulation(TEMPLATE_COUNT);
  const templates = Array.from({ length: templateCount }, (_, index) => population.templateFor(index * 373 % TEMPLATE_COUNT));
  for (const { moves, states } of templates) {
    for (const [index, move] of moves.entries()) {
      if (!Array.isArray(move)) continue;
      assert.equal(states[index].cells[move[1]], null);
      assert.equal(slideTarget(states[index], ...move), move[1]);
    }
  }
  const repeated = Array.from({ length: count }, (_, index) => templates[index % templates.length]);
  const mixed = repeated.map((template, index) => mixedGame(index, template));
  const repeatedCoverage = coverage(repeated);
  const mixedCoverage = coverage(mixed);
  assert.equal(repeatedCoverage.paths, templateCount);
  assert.equal(mixedCoverage.paths, count);
  assert.equal(mixedCoverage.seeds, count);
  assert.ok(mixedCoverage.powers > 0 && mixedCoverage.swipes > 0 && mixedCoverage.roundsWithLifeLoss > 0);

  const scenarios = {
    repeated: repeated.map((template, index) => submitted(template, index)),
    mixed: mixed.map((game, index) => submitted(game, count + index)),
  };
  const warmup = Array.from({ length: warmupCount }, (_, index) => {
    const game = index < templateCount ? repeated[index] : mixedGame(count + index, templates[index % templateCount]);
    return submitted(game, count * 2 + index);
  });
  return { scenarios, warmup, repeatedCoverage, mixedCoverage };
}

async function run() {
  const options = parseArgs({ options: {
    count: { type: 'string', default: '6000' },
    results: { type: 'string' },
    'mixed-first': { type: 'boolean' },
  } }).values;
  const count = Number(options.count);
  assert.ok(Number.isInteger(count) && count >= templateCount && count <= 15000 && count % templateCount === 0,
    `--count must be a multiple of ${templateCount} between ${templateCount} and 15000`);
  const { recordResult } = await import(options.results
    ? pathToFileURL(resolve(options.results)).href
    : new URL('../server/results.mjs', import.meta.url).href);

  // The same isolated generator supplies pristine V7 fixtures to every implementation.
  const setupStarted = performance.now();
  const worker = new Worker(new URL(import.meta.url), { workerData: count });
  const { scenarios, warmup, repeatedCoverage, mixedCoverage } = await new Promise((done, fail) => {
    let fixtures;
    worker.once('message', message => { fixtures = message; });
    worker.once('error', fail);
    worker.once('exit', code => {
      if (code === 0 && fixtures) done(fixtures);
      else fail(new Error(`Fixture generator exited with code ${code}`));
    });
  });
  const setupMs = rounded(performance.now() - setupStarted);
  await measure(recordResult, warmup);

  const { body, expected } = warmup.at(-1);
  const checked = JSON.parse(body);
  const failStore = { saveBest: () => assert.fail('Invalid result reached storage') };
  for (const [moves, status] of [[[], 422], [['power'], 422], [[[25, 0]], 400], [[...checked.moves, 'up'], 422]]) {
    assert.equal((await recordResult(JSON.stringify({ ...checked, moves }), failStore)).status, status);
  }
  await measure(recordResult, [{ body: JSON.stringify({ ...checked, score: 0, stars: 99 }), expected }]);

  const order = options['mixed-first'] ? ['mixed', 'repeated'] : ['repeated', 'mixed'];
  const timings = {};
  for (const scenario of order) timings[scenario] = await measure(recordResult, scenarios[scenario]);

  console.log(JSON.stringify({
    node: process.version,
    scope: 'Sequential recordResult calls. JSON parsing, replay and response serialization with an in-memory recording store.',
    setupMs,
    warmupResults: warmup.length,
    order,
    repeated: { coverage: repeatedCoverage, ...timings.repeated },
    mixed: { coverage: mixedCoverage, ...timings.mixed },
  }, null, 2));
}

if (isMainThread) await run();
else parentPort.postMessage(prepareFixtures(workerData));
