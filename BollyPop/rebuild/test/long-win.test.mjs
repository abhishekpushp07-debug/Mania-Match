import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getLegacyGroups as getGroups } from '../public/match-bank.mjs';
import { replayRound } from '../public/round-replay.mjs';
import { recordResult } from '../server/results.mjs';
import { longWin } from '../tools/long-win.mjs';

const player = '0dd50702-07a3-4b5e-9525-b57d17df1514';
const save = (game, store) => recordResult(JSON.stringify({ player, ...game }), store);
const noWrites = { saveBest: () => assert.fail('unexpected result write') };

test('a 280-turn gap win retains its local score when submitted', async () => {
  const game = longWin();
  const { state } = replayRound(getGroups('politics', game.number), game.number, game);
  assert.equal(state.moves, 280);
  assert.equal(state.status, 'won');
  assert.equal(state.lives, 5);
  assert.equal(state.score, 1490);
  assert.equal(state.stars, 3);

  const writes = [];
  const result = await save({ ...game, score: 999999, stars: 1 }, {
    saveBest(entry) {
      writes.push(entry);
      return { score: entry.score, stars: entry.stars, updated: true };
    },
  });
  assert.equal(result.status, 200);
  const expected = { player, mode: game.mode, number: game.number, score: state.score, stars: state.stars };
  assert.deepEqual(writes, [expected]);
  assert.deepEqual(JSON.parse(result.body), { ...expected, updated: true });
});

test('late illegal, incomplete and trailing slides in long replays cannot write a win', async () => {
  const game = longWin();
  const prefix = game.moves.slice(0, -1);
  for (const moves of [prefix, [...prefix, [22, 22]], [...game.moves, [23, 22]]]) {
    assert.equal((await save({ ...game, moves }, noWrites)).status, 422);
  }
});

test('gap rounds use the save limit and archived replay formats keep their original caps', async () => {
  const game = longWin();
  for (const [version, limit] of [[1, 256], [2, 256], [3, 1024], [4, 1024]]) {
    const moves = Array(limit).fill('power');
    assert.equal((await save({ ...game, version, moves }, noWrites)).status, 422);
    moves.push('power');
    assert.equal((await save({ ...game, version, moves }, noWrites)).status, 400);
  }
});
