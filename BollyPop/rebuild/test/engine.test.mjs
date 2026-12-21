import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, play, replay } from '../legacy/engine.mjs';

function level(mode = 'bollywood', number = 1) {
  const pairs = Array.from({ length: 12 }, (_, i) => ({ left: 'L' + i, right: 'R' + i }));
  return { mode, number, pairs };
}

function link(state, match = true) {
  const a = state.cards.findIndex(c => !c.cleared && c.side === 'left');
  const b = state.cards.findIndex(c => !c.cleared && c.side === 'right' &&
    (c.pair === state.cards[a].pair) === match);
  return [a, b];
}

function assertSolvable(state) {
  const { cards, matchedPairs, freePairs, status } = state;
  for (let pair = 0; pair < 12; pair++) {
    const members = cards.filter(c => c.pair === pair);
    assert.equal(members.length, 2);
    assert.equal(members[0].cleared, members[1].cleared);
  }
  assert.equal(cards[12].cleared, status === 'won');
  assert.equal(cards.filter(c => c.cleared && c.side !== 'bonus').length,
    2 * (matchedPairs + freePairs));
}

test('the starting board has a fixed center and a reproducible shuffle across releases', () => {
  const initial = createGame(level());
  assert.deepEqual(initial.cards.map(c => c.text), [
    'L11', 'R0', 'L1', 'R2', 'R10',
    'L8', 'L5', 'R6', 'R11', 'R4',
    'R7', 'L4', '★', 'L7', 'L0',
    'L10', 'L3', 'R1', 'L2', 'L6',
    'L9', 'R5', 'R9', 'R8', 'R3',
  ]);
  assert.deepEqual(initial.cards[12], { text: '★', pair: -1, side: 'bonus', cleared: false });
  assert.equal(initial.lives, 5);
  assert.equal(initial.status, 'playing');
  assert.equal(initial.stars, 0);
  assert.equal(initial.score, 0);
  assert.equal(initial.lastMove, null);
  assert.deepEqual(replay(level(), []), initial);
  assertSolvable(initial);
});

test('all 3,000 mode and level seeds give distinct arrangements of the same cards', () => {
  const seen = new Set();
  for (const mode of ['bollywood', 'cricket', 'history']) {
    for (let number = 1; number <= 1000; number++) {
      const { cards } = createGame(level(mode, number));
      assert.equal(cards.length, 25);
      assert.equal(cards[12].side, 'bonus');
      seen.add(cards.map(c => c.text).join(','));
    }
  }
  assert.equal(seen.size, 3000);
});

test('snapshots do not mutate the input or earlier states', () => {
  const input = level();
  const state = createGame(input);
  assert.deepEqual(input, level());
  const [a, b] = link(state);
  const next = play(state, b, a);
  assert.deepEqual(state, createGame(level()));
  assert.equal(next.score, 100);
  assert.deepEqual(next.lastMove, { a: b, b: a, matched: true, cleared: [b, a] });
  assert.throws(() => { next.lives = 7; }, TypeError);
  assert.throws(() => { next.cards[a].cleared = false; }, TypeError);
  assert.throws(() => { next.cards.pop(); }, TypeError);
  assert.throws(() => { next.lastMove.cleared.pop(); }, TypeError);
});

test('every possible first link clears whole pairs, with the touched cards first', () => {
  const state = createGame(level('history', 1000));
  for (const [a, first] of state.cards.entries()) {
    for (const [b, second] of state.cards.entries()) {
      if (a === b || a === 12 || b === 12) continue;
      const next = play(state, a, b);
      const { cleared, matched } = next.lastMove;
      assert.deepEqual(cleared.slice(0, 2), [a, b]);
      assert.equal(matched, first.pair === second.pair);
      assert.equal(cleared.length, matched ? 2 : 8);
      assert.equal(next.lives, matched ? 5 : 4);
      assert.equal(next.score, matched ? 100 : 0);
      assert.equal(next.status, 'playing');
      assert.equal(next.stars, 0);
      if (!matched) {
        assert.equal(next.cards[cleared[2]].pair, first.pair);
        assert.equal(next.cards[cleared[3]].pair, second.pair);
      }
      assertSolvable(next);
    }
  }
});

test('a saved mixed round still replays with the same free cards and score', () => {
  const moves = [[0, 8], [15, 19], [5, 23], [3, 18], [6, 21], [9, 11],
    [13, 10], [16, 24], [20, 22]];
  const afterMiss = replay(level(), moves.slice(0, 2));
  assert.deepEqual(afterMiss.lastMove.cleared, [15, 19, 4, 7, 1, 14, 2, 17]);
  assert.equal(afterMiss.score, 100);
  const final = replay(level(), moves);
  assert.equal(final.status, 'won');
  assert.equal(final.score, 800);
  assert.equal(final.lives, 4);
  assert.equal(final.stars, 2);
});

test('all possible sequences of correct and incorrect choices replay exactly', () => {
  const input = level('cricket', 571);
  const outcomes = new Set();
  function visit(state, moves, correct, mistakes, remaining) {
    assertSolvable(state);
    assert.equal(state.matchedPairs, correct);
    assert.equal(state.freePairs, 12 - remaining - correct);
    assert.equal(state.lives, 5 - mistakes);
    assert.equal(state.score, 100 * correct);
    assert.deepEqual(replay(input, moves), state);
    if (remaining === 0) {
      assert.equal(state.status, 'won');
      assert.equal(state.stars, [3, 2, 1, 1][mistakes]);
      assert.equal(state.lastMove.cleared.at(-1), 12);
      assert.ok(state.cards.every(c => c.cleared));
      assert.throws(() => play(state, 0, 1), /over/);
      outcomes.add(mistakes);
      return;
    }
    assert.equal(state.status, 'playing');
    assert.equal(state.stars, 0);
    const good = link(state);
    visit(play(state, ...good), [...moves, good], correct + 1, mistakes, remaining - 1);
    if (remaining >= 2) {
      const bad = link(state, false);
      const next = play(state, ...bad);
      const removed = Math.min(remaining, 4);
      assert.equal(next.lastMove.cleared.length, 2 * removed + (remaining <= 4 ? 1 : 0));
      visit(next, [...moves, bad], correct, mistakes + 1, remaining - removed);
    }
  }
  visit(createGame(input), [], 0, 0, 12);
  // Four pairs per miss means even three straight misses exhaust a fresh board.
  assert.deepEqual([...outcomes].sort(), [0, 1, 2, 3]);
});

test('a last-life mistake loses even if the final remaining pairs clear', () => {
  let state = createGame(level());
  for (let i = 0; i < 10; i++) state = play(state, ...link(state));
  // A reduced-life fixture exercises the terminal branch unreachable from five lives.
  const lost = play({ ...state, lives: 1 }, ...link(state, false));
  assert.equal(lost.status, 'lost');
  assert.equal(lost.lives, 0);
  assert.equal(lost.stars, 0);
  assert.equal(lost.score, state.score);
  assert.equal(lost.cards[12].cleared, false);
  assert.throws(() => play(lost, 0, 1), /over/);
});

test('replay rejects malformed, illegal and post-victory moves', () => {
  const input = level();
  for (const moves of [null, {}, '0,1', Array(1), [null], [[]], [[1]], [[0, 1, 2]],
    [{ a: 0, b: 1 }], [[0, 0]], [[12, 0]], [[0, 12]], Array(13).fill([0, 1])]) {
    assert.throws(() => replay(input, moves));
  }
  for (const bad of [-1, 25, 0.5, Infinity, NaN, null, '1', {}, [], false, undefined]) {
    assert.throws(() => replay(input, [[bad, 0]]), RangeError);
    assert.throws(() => replay(input, [[0, bad]]), RangeError);
  }
  const firstMove = link(createGame(input));
  assert.throws(() => replay(input, [firstMove, firstMove]), /cleared/);
  const moves = [];
  for (let i = 0; i < 3; i++) moves.push(link(replay(input, moves), false));
  assert.throws(() => replay(input, [...moves, [0, 1]]), /over/);
});

test('levels require a known mode, a valid number and twelve unambiguous pairs', () => {
  for (const mode of ['unknown', null, 0]) assert.throws(() => createGame(level(mode)));
  for (const n of [0, -1, 1001, 1.5, '2', NaN, Infinity]) {
    assert.throws(() => createGame(level('history', n)));
  }
  for (const pairs of [null, {}, [], Array(12), level().pairs.slice(1), [...level().pairs, {}]]) {
    assert.throws(() => createGame({ ...level(), pairs }));
  }
  for (const side of ['left', 'right']) {
    const input = level();
    for (const label of ['', '   ', null, 3, {}, ' ' + input.pairs[1][side].toLowerCase()]) {
      input.pairs[0][side] = label;
      assert.throws(() => createGame(input));
    }
  }
});
