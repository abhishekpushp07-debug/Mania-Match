import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as engine from '../public/match-engine.mjs';

const { createMatch, hintMatch, playMatch } = engine;
const deck = sizes => sizes.map((n, group) => ({
  answer: 'answer ' + group,
  clues: Array.from({ length: n - 1 }, (_, i) => 'clue ' + group + '-' + i),
}));

test('staged deals keep every supplied family, the intended gaps and no side contacts', () => {
  for (const [level, sizes] of [
    [21, [3, 3, 3, 3, 4, 4]], [50, [3, 3, 4, 5, 5]],
    [51, [4, 4, 4, 4, 4]], [200, [4, 5, 5, 6]],
    [201, [5, 5, 5, 5]], [251, [5, 5, 5, 6]], [501, [5, 5, 6, 6]], [1000, [5, 6, 6, 6]],
  ]) {
    const groups = deck(sizes);
    for (const seed of [0, 1, level, 0xffffffff]) {
      const s = createMatch(groups, seed, level);
      assert.equal(s.initial, sizes.reduce((n, size) => n + size, 0));
      assert.equal(s.cells.filter(t => !t).length, 25 - s.initial);
      assert.deepEqual(s.best, sizes.map(() => 1));
      for (const [i, n] of sizes.entries()) {
        assert.equal(s.cells.filter(tile => tile?.group === i).length, n);
      }
    }
  }
  for (const [level, sizes] of [
    [21, [2, 6, 6, 6]], [51, [3, 5, 6, 6]], [201, [4, 5, 5, 6]], [1000, [6, 6, 6, 6]],
  ]) assert.throws(() => createMatch(deck(sizes), 1, level), RangeError);
});

test('staged powers limit automatic clears while archived catalogues keep all three', () => {
  for (const [level, limit] of [[21, 2], [50, 2], [51, 1], [201, 1], [1000, 1]]) {
    const state = createMatch(deck([5, 5, 5, 5]), 42, level);
    assert.equal(engine.powerLimit(state), limit);
    const turn = playMatch({ ...state, power: 'monsoon' }, { power: true });
    assert.equal(turn.events.filter(e => e.type === 'power').length, limit);
    assert.equal(turn.state.power, null);
    assert.equal(turn.state.status, 'playing');
  }
  const archived = createMatch(deck([2, 6, 4, 3, 2, 2, 2, 2, 2]), 42, 1000);
  assert.equal(engine.powerLimit(archived), 3);
  assert.equal(archived.initial, 23);
});

// Sparse late-game boards. The first seat in each family holds its answer.
function endgame(...families) {
  const state = createMatch(deck([5, 6, 6, 6]), 23, 1000);
  const cells = Array(25).fill(null);
  for (const [group, positions] of families.entries()) {
    for (const [i, index] of positions.entries()) {
      cells[index] = { id: group + '-' + i, kind: i ? 'clue' : 'answer', text: 'tile ' + index,
        group, need: positions.length - 1 };
    }
  }
  return { ...state, cells, remaining: families.flat().length, movesLeft: 1 };
}

test('a partial stack remains movable and only its complete family can score a blast', () => {
  const state = endgame([0, 2, 4, 20, 24]);
  assert.equal(playMatch(state, { a: 0, b: 2 }).state, state);
  const turn = playMatch(state, { a: 2, b: 1 });
  assert.equal(turn.events.find(e => e.type === 'merge').size, 2);
  assert.equal(turn.state.cells[0].packed.length, 1);
  assert.equal(turn.state.power, null);
  const moved = playMatch(turn.state, { a: 0, b: 5 });
  assert.deepEqual(moved.state.cells[5].packed, ['tile 2']);
  let s = moved.state;
  while (s.status === 'playing' && s.moves < 30) {
    const next = playMatch(s, hintMatch(s));
    const blast = next.events.find(e => e.type === 'blast');
    if (blast) assert.equal(blast.size, 5);
    s = next.state;
  }
  assert.equal(s.status, 'won');
  assert.equal(s.power, 'tide');
});

test('life loss removes whole families first and leaves no undersized scoring family', () => {
  const first = [0, 4, 10, 14, 20, 24];
  const second = [2, 6, 8, 16, 18, 22];
  for (const other of [second.slice(0, 5), second]) {
    const state = endgame(first, other);
    const turn = playMatch(state, { a: 0, b: 1 });
    const miss = turn.events.at(-1);
    assert.equal(miss.type, 'miss');
    assert.equal(miss.points, 0);
    assert.equal(turn.state.score, 0);
    assert.equal(turn.state.lives, 4);
    if (other.length === 5) {
      assert.deepEqual(new Set(miss.indices), new Set(other));
      assert.ok(turn.state.cells.filter(Boolean).every(t => t.need === 5));
    } else {
      assert.equal(miss.indices.length, 2);
      assert.ok(turn.state.cells.filter(Boolean).every(t => t.need === 4));
      assert.equal(turn.state.cells.filter(t => t?.kind === 'answer').length, 2);
    }
    let s = turn.state;
    while (s.status === 'playing' && s.moves < 40) {
      const result = playMatch(s, hintMatch(s));
      for (const event of result.events) {
        assert.notEqual(event.type, 'pair');
        if (event.type === 'blast') assert.ok(event.size >= 5);
      }
      s = result.state;
    }
    assert.equal(s.status, 'won');
  }
});
