import assert from 'node:assert/strict';
import test from 'node:test';
import { PAIR_COUNT } from '../legacy/engine.mjs';
import { recordResult } from '../server/results.mjs';
import { createPopulation, sessionIdentity } from '../tools/session-client.mjs';

test('sessions retain independent board progress and start a new round after a win', () => {
  const population = createPopulation(12);
  assert.equal(population.size, 12);
  assert.deepEqual(population.inspect(), { active: 12, wins: 0, moves: 0, levels: 0, distinctPlayers: 12 });
  assert.deepEqual(population.stepBatch(12, 12), []);
  for (const bounds of [[-1, 1], [4, 3], [0, 13], [0, 1.5]]) {
    assert.throws(() => population.stepBatch(...bounds), RangeError);
  }

  const [first] = population.stepBatch(11, 12);
  const { player, mode } = sessionIdentity(11);
  assert.deepEqual({ ...first, moves: first.moves.length }, { player, mode, number: 12, moves: 12 });
  assert.deepEqual(population.stepBatch(0, 11), []);
  assert.deepEqual(population.inspect(), { active: 12, wins: 1, moves: 12, levels: 1, distinctPlayers: 12 });

  for (let turn = 1; turn < PAIR_COUNT; turn++) {
    assert.deepEqual(population.stepBatch(11, 12), []);
  }
  const [second] = population.stepBatch(11, 12);
  assert.deepEqual({ ...second, moves: second.moves.length }, { player, mode, number: 13, moves: 12 });
  assert.deepEqual(population.inspect(), { active: 12, wins: 2, moves: 24, levels: 2, distinctPlayers: 12 });
});

test('twelve sweeps produce one perfectly scored replay accepted by the result handler per session', async () => {
  const size = 36;
  const population = createPopulation(size);
  const store = {
    async saveBest({ score, stars }) {
      return { score, stars, updated: true };
    },
  };
  const players = new Set();
  for (let sweep = 1; sweep <= PAIR_COUNT; sweep++) {
    const wins = [...population.stepBatch(0, 15), ...population.stepBatch(15, size)];
    assert.equal(wins.length, 3);
    for (const result of wins) {
      assert.equal(players.has(result.player), false);
      players.add(result.player);
      const response = await recordResult(JSON.stringify(result), store);
      const { player, mode, number } = result;
      assert.equal(response.status, 200);
      assert.deepEqual(JSON.parse(response.body), { player, mode, number, score: 1200, stars: 3, updated: true });
    }
    assert.deepEqual(population.inspect(), {
      active: size, wins: sweep * 3, moves: sweep * size, levels: sweep * 3, distinctPlayers: size,
    });
  }
  assert.equal(players.size, size);
});

test('the first 3,000 sessions cover every mode and level with varied turn orders on repeated boards', () => {
  const size = 3001;
  const population = createPopulation(size);
  const results = new Map();
  for (let sweep = 0; sweep < PAIR_COUNT; sweep++) {
    for (const result of population.stepBatch(0, size)) results.set(result.player, result);
  }

  assert.equal(results.size, size);
  assert.deepEqual(population.inspect(), { active: size, wins: size, moves: size * 12, levels: 3000, distinctPlayers: size });
  for (const [index, mode, number] of [[0, 'bollywood', 1], [1000, 'cricket', 1], [2999, 'history', 1000]]) {
    const result = results.get(sessionIdentity(index).player);
    assert.equal(result.mode, mode);
    assert.equal(result.number, number);
  }

  const first = results.get(sessionIdentity(0).player);
  const repeated = results.get(sessionIdentity(3000).player);
  assert.notEqual(first.player, repeated.player);
  assert.equal(first.mode, repeated.mode);
  assert.equal(first.number, repeated.number);
  assert.notDeepEqual(first.moves, repeated.moves);
});
