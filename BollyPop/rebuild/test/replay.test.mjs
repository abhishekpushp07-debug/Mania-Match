import assert from 'node:assert/strict';
import test from 'node:test';
import { BONUS_POSITION, createGame, play, replay } from '../legacy/engine.mjs';
import { getLevel } from '../legacy/levels.mjs';
import { recordResult } from '../server/results.mjs';

const player = '00000000-0000-4000-8000-000000000001';

function finish(level, missAt) {
  let state = createGame(level);
  const moves = [];
  while (state.status === 'playing') {
    const a = state.cards.findIndex(card => !card.cleared && card.pair >= 0);
    const miss = missAt.includes(moves.length);
    const b = state.cards.findLastIndex((card, i) => i !== a && !card.cleared && card.pair >= 0
      && (card.pair !== state.cards[a].pair) === miss);
    moves.push([a, b]);
    state = play(state, a, b);
  }
  return moves;
}

test('cold and reused boards agree with engine replay across all 3,000 levels', async () => {
  const store = { saveBest: ({ score, stars }) => ({ score, stars, updated: true }) };
  // Include consecutive misses, separated misses and a miss with only two pairs left.
  const patterns = [[0, 1, 2], [1, 4], [10]];
  for (const mode of ['bollywood', 'cricket', 'history']) {
    for (let number = 1; number <= 1000; number++) {
      const level = getLevel(mode, number);
      for (const missAt of [patterns[number % patterns.length], []]) {
        const moves = finish(level, missAt);
        const expected = replay(level, moves);
        const body = JSON.stringify({ player, mode, number, moves, score: 99999, stars: 42 });
        const result = await recordResult(body, store);
        assert.equal(expected.status, 'won');
        assert.equal(result.status, 200, body);
        assert.deepEqual(JSON.parse(result.body), {
          player, mode, number, score: expected.score, stars: expected.stars, updated: true,
        });
      }
    }
  }
});

test('illegal and incomplete replays leave a cached board usable and never write results', async () => {
  const key = { player, mode: 'history', number: 571 };
  const level = getLevel(key.mode, key.number);
  const win = finish(level, [0]);
  const [first] = win;
  const free = replay(level, [first]).lastMove.cleared.slice(-2);
  const invalid = 'The move list is invalid for this level.';
  const incomplete = 'The move list did not complete the level.';
  const store = { saveBest: () => assert.fail('Unexpected write') };
  for (const [moves, error] of [
    [[], incomplete], [win.slice(0, -1), incomplete],
    [[[0, BONUS_POSITION]], invalid], [[[0, 0]], invalid],
    [[first, first], invalid], [[first, free], invalid], [[...win, first], invalid],
  ]) {
    const result = await recordResult(JSON.stringify({ ...key, moves }), store);
    assert.equal(result.status, 422);
    assert.deepEqual(JSON.parse(result.body), { error });
  }
  const result = await recordResult(JSON.stringify({ ...key, moves: win }), {
    saveBest: best => ({ ...best, updated: true }),
  });
  assert.equal(result.status, 200);
  assert.deepEqual(JSON.parse(result.body), { ...key, score: 800, stars: 2, updated: true });
});
