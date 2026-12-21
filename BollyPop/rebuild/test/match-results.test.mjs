import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, hintMatch, playMatch } from '../public/colour-v2.mjs';
import { getLegacyGroups as getGroups } from '../public/match-bank.mjs';
import { recordResult } from '../server/results.mjs';
import { openResultsStore } from '../server/sqlite.mjs';

const player = '0dd50702-07a3-4b5e-9525-b57d17df1514';
const save = (input, store) => recordResult(JSON.stringify(input), store);
function finish(topic, number) {
  const game = { player, mode: 'match:' + topic, number, version: 2, seed: 12, moves: [] };
  let state = createMatch(getGroups(topic, number), game.seed, number);
  const play = action => {
    game.moves.push(action.direction ?? [action.a, action.b]);
    const next = playMatch(state, action).state;
    assert.equal(next.moves, state.moves + 1);
    state = next;
  };
  play({ direction: 'left' });
  while (state.status === 'playing' && game.moves.length < 256) play(hintMatch(state));
  assert.equal(state.status, 'won');
  return { game, state };
}

test('the server replays colour swipes and neighbour swaps, ignores claimed points and keeps the best once per topic', async () => {
  const store = openResultsStore(':memory:');
  try {
    for (const topic of ['bollywood', 'cricket', 'politics']) {
      const { game, state } = finish(topic, 1);
      const result = await save({ ...game, score: 10000000, stars: 0 }, store);
      assert.equal(result.status, 200);
      assert.deepEqual(JSON.parse(result.body), {
        player, mode: game.mode, number: 1, stars: 3, score: state.score, updated: true,
      });
      assert.equal(JSON.parse((await save(game, store)).body).updated, false);
    }
  } finally {
    store.close();
  }
});

test('malformed, incomplete, trailing or no-op moves never reach storage', async () => {
  const store = { saveBest: () => assert.fail('unexpected write') };
  const { game } = finish('politics', 1000);
  for (const patch of [
    { seed: 0 }, { seed: 1.5 }, { seed: 0xffffffff }, { version: 6 }, { mode: 'match:history' },
    { moves: [[25, 0]] }, { moves: [null] }, { moves: ['diagonal'] }, { moves: Array(257).fill('up') },
  ]) {
    assert.equal((await save({ ...game, ...patch }, store)).status, 400);
  }
  for (const moves of [[], [[2, 2]], [[0, 24]], [[4, 5]], game.moves.slice(0, -1), [...game.moves, 'up']]) {
    assert.equal((await save({ ...game, moves }, store)).status, 422);
  }
});

test('a power must be earned before it can trigger a replayable chain', async () => {
  const store = openResultsStore(':memory:');
  try {
    const input = { player, mode: 'match:bollywood', number: 1, seed: 123, version: 2, moves: ['power'] };
    assert.equal((await save(input, store)).status, 422);
    input.moves = [];
    let state = createMatch(getGroups('bollywood', 1), input.seed, input.number);
    let used = false;
    while (state.status === 'playing' && input.moves.length < 256) {
      if (state.power === 'monsoon' && !used) {
        used = true;
        input.moves.push('power');
        state = playMatch(state, { power: true }).state;
      } else {
        const { a, b } = hintMatch(state);
        input.moves.push([a, b]);
        state = playMatch(state, { a, b }).state;
      }
    }
    assert.equal(used, true);
    assert.equal(state.status, 'won');
    const reply = await save(input, store);
    assert.equal(reply.status, 200);
    assert.equal(JSON.parse(reply.body).score, state.score);
  } finally {
    store.close();
  }
});

test('V4 wins and a V4 save continued under contact rules replay exactly on the server', async () => {
  const old = await import('../public/colour-v1.mjs');
  const { replayRound } = await import('../public/round-replay.mjs');
  const groups = getGroups('bollywood', 1);
  const game = { player, mode: 'match:bollywood', number: 1, version: 1, seed: 6, moves: [[11, 12]] };
  const active = old.playMatch(old.createMatch(groups, 6, 1), { a: 11, b: 12 }).state;
  assert.equal(active.score, 0);
  assert.deepEqual(replayRound(groups, 1, game).state, active);
  assert.equal(replayRound(groups, 1, { ...game, version: 2 }).state.score, 40);
  for (const version of [1, 2]) {
    const input = { ...game, version, moves: [...game.moves] };
    if (version === 2) input.legacyTurns = 1;
    let current = active;
    for (let i = 0; i < 100 && current.status === 'playing'; i++) {
      const move = version === 1 ? old.hintMatch(current) : hintMatch(current);
      input.moves.push([move.a, move.b]);
      current = (version === 1 ? old.playMatch : playMatch)(current, move).state;
    }
    assert.equal(current.status, 'won');
    const store = openResultsStore(':memory:');
    try {
      const result = await save(input, store);
      assert.equal(result.status, 200);
      assert.equal(JSON.parse(result.body).score, current.score);
      assert.deepEqual(replayRound(groups, 1, input).state, current);
    } finally {
      store.close();
    }
  }
  for (const legacyTurns of [0, -1, 0.1, '1', 2, null]) {
    assert.throws(() => replayRound(groups, 1, { ...game, version: 2, legacyTurns }), RangeError);
  }
  assert.throws(() => replayRound(groups, 1, { ...game, legacyTurns: 1 }), RangeError);
});

test('format 3 rejects blocked slides and replay mixing and verifies a long-slide win', async () => {
  const live = await import('../public/match-engine.mjs');
  const base = { player, mode: 'match:bollywood', number: 1, version: 3, seed: 6 };
  const store = openResultsStore(':memory:');
  try {
    const moves = [];
    let state = live.createMatch(getGroups('bollywood', 1), 6, 1);
    for (const action of [{a:14,b:4}, {a:4,b:14}]) {
      state = live.playMatch(state, action).state;
      moves.push([action.a, action.b]);
    }
    while (state.status === 'playing' && moves.length < 256) {
      const action = state.power ? { power: true } : live.hintMatch(state);
      state = live.playMatch(state, action).state;
      moves.push(action.power ? 'power' : [action.a, action.b]);
    }
    assert.equal(state.status, 'won');
    for (const invalid of [[2, 3], [0, 4], [1, 2], [2, 8]]) {
      assert.equal((await save({ ...base, moves: [invalid, ...moves] }, store)).status, 422);
    }
    assert.equal((await save({ ...base, moves, legacyTurns: 1 }, store)).status, 422);
    const win = await save({ ...base, moves }, store);
    assert.equal(win.status, 200);
    assert.equal(JSON.parse(win.body).score, state.score);
  } finally {
    store.close();
  }
});
