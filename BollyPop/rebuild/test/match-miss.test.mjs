import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMatch, hintMatch, moveLimit, playMatch } from '../public/colour-v2.mjs';

function deal(sizes, seed = 1) {
  const groups = sizes.map((size, group) => ({
    answer: 'actor ' + group,
    clues: Array.from({ length: size - 1 }, (_, i) => 'film ' + group + '-' + i),
  }));
  return createMatch(groups, seed, 2);
}

// Each digit is a colour, dots are gaps. These boards have a single move
// left and have already seen every group one tile away from completion.
function lastMove(sizes, rows) {
  const s = deal(sizes);
  const stock = sizes.map((_, group) => s.cells.filter(t => t.group === group));
  const cells = [...rows.join('')].map(c => c === '.' ? null : stock[c].pop());
  assert.equal(cells.length, 25);
  assert.ok(!cells.includes(undefined));
  return { ...s, cells, remaining: cells.filter(Boolean).length, movesLeft: 1,
    best: sizes.map(n => n - 1), score: 130 };
}

function checkMiss(s, a, b, removed) {
  const { state, events } = playMatch(s, { a, b });
  const index = events.findIndex(e => e.type === 'miss');
  assert.ok(index >= 0);
  const miss = events[index];
  const before = index ? events[index - 1].cells : s.cells;
  assert.equal(miss.points, 0);
  assert.equal(state.score, s.score);
  assert.equal(state.lives, s.lives - 1);
  assert.equal(state.remaining, s.remaining - removed.length);
  assert.equal(new Set(miss.indices).size, removed.length);
  assert.deepEqual(miss.indices.map(i => before[i].group).sort(), removed);
  assert.ok(miss.indices.every(i => miss.cells[i] === null));
  assert.deepEqual(events.at(-1).cells, state.cells);
  for (const snapshot of [miss.cells, state.cells]) {
    for (const group of new Set(snapshot.filter(Boolean).map(t => t.group))) {
      const tiles = snapshot.filter(t => t?.group === group);
      assert.equal(tiles.filter(t => t.kind === 'answer').length, 1);
      assert.ok(tiles.some(t => t.kind === 'clue'));
      const total = tiles.reduce((n, t) => n + 1 + (t.packed?.length ?? 0), 0);
      assert.ok(tiles.every(t => t.need === total - 1));
    }
  }
  return state;
}

test('a miss clears a whole pair and trio in the moved colours for zero points', () => {
  const s = lastMove([2, 3, 5, 5, 5, 5], ['01234', '23405', '45123', '52345', '34512']);
  checkMiss(s, 0, 1, [0, 0, 1, 1, 1]);
});

test('relief keeps answers with a clue when no whole colours total five', () => {
  const s = lastMove([6, 6, 6, 4, 3], ['04231', '23401', '40120', '12310', '32012']);
  checkMiss(s, 0, 1, [0, 0, 4, 4, 4]);
});

test('on a board of pairs relief stops at four, even when that finishes the level', () => {
  const sizes = [2, 2, 2, 4, 5, 5, 5];
  const six = lastMove(sizes, ['.....', '.....', '.....', '0....', '12012']);
  const left = checkMiss(six, 20, 21, [1, 1, 2, 2]);
  assert.equal(left.remaining, 2);
  assert.equal(left.status, 'playing');
  const four = lastMove(sizes, ['.....', '.....', '.....', '.....', '01.01']);
  const end = checkMiss(four, 20, 21, [0, 0, 1, 1]);
  assert.equal(end.remaining, 0);
  assert.equal(end.status, 'won');
});

test('a swipe miss clears only five, even when gravity would complete another pair', () => {
  const s = { ...deal([2, 6, 4, 3, 2, 2, 2, 2, 2], 5), movesLeft: 1 };
  const { state, events } = playMatch(s, { direction: 'up' });
  const miss = events.find(e => e.type === 'miss');
  assert.equal(miss.indices.length, 5);
  assert.ok(!events.some(e => e.type === 'pair' || e.type === 'blast'));
  assert.equal(state.remaining, 20);
  const ids = cells => cells.filter(Boolean).map(t => t.id).sort();
  assert.deepEqual(ids(state.cells), ids(miss.cells));
  assert.deepEqual(playMatch(s, { direction: 'up' }), { state, events });
  assert.equal(state.score, 0);
  assert.equal(state.power, null);
  assert.equal(state.streak, 0);
  assert.equal(state.movesLeft, moveLimit);
});

test('reversible swaps on a fresh board can exhaust all five lives', () => {
  let s = deal([5, 5, 5, 5, 5], 2);
  for (const [a, b] of [[0, 1], [1, 0], [3, 4], [8, 7], [13, 14]]) {
    for (let left = moveLimit; left > 0; left--) {
      assert.equal(s.movesLeft, left);
      const { state, events } = playMatch(s, s.cells[a] ? { a, b } : { a: b, b: a });
      assert.equal(state.moves, s.moves + 1);
      assert.equal(state.score, 0);
      assert.equal(state.lives, s.lives - Number(left === 1));
      if (left === 1) {
        const miss = events.findIndex(e => e.type === 'miss');
        assert.ok(miss > 0);
        const { indices } = events[miss];
        assert.equal(indices.length, state.lives ? 5 : 0);
        const colours = indices.map(i => events[miss - 1].cells[i].group);
        assert.equal(new Set(colours).size, state.lives ? 1 : 0);
      }
      s = state;
    }
  }
  assert.equal(s.status, 'lost');
  assert.equal(s.lives, 0);
  assert.equal(s.remaining, 5);
  assert.equal(s.stars, 0);
  assert.deepEqual(playMatch(s, { direction: 'up' }), { state: s, events: [] });
});

test('relief preserves packed clues on surviving colours and allows their full blast later', () => {
  const s = lastMove([2, 3, 5, 5, 5, 5], ['01234', '23405', '45123', '52345', '34512']);
  s.cells = s.cells.map(t => t.group !== 2 ? t : t.kind === 'answer'
    ? { ...t, need: 5, packed: ['previously merged film'] } : { ...t, need: 5 });
  let state = checkMiss(s, 0, 1, [0, 0, 1, 1, 1]);
  assert.deepEqual(state.cells.find(t => t?.packed).packed, ['previously merged film']);
  for (let i = 0; i < 40; i++) {
    const actor = state.cells.findIndex(t => t?.group === 2 && t.kind === 'answer');
    assert.ok(actor >= 0);
    const result = playMatch(state, hintMatch(state, actor));
    const blast = result.events.find(e => e.type === 'blast' && e.size === 6);
    if (blast) {
      assert.equal(blast.power, 'monsoon');
      assert.equal(result.state.lives, 4);
      return;
    }
    state = result.state;
  }
  assert.fail('surviving colour should remain playable');
});

test('relief never leaves a completed answer and clue together without a legal hint', () => {
  const s = deal([6, 6, 6, 4, 3], 5);
  const stock = s.cells.filter(t => t.group === 0).sort((a, b) => a.id.localeCompare(b.id));
  s.cells = Array(25).fill(null);
  for (const [i, seat] of [20, 21, 0, 1, 2, 3].entries()) s.cells[seat] = stock[i];
  s.remaining = 6;
  s.movesLeft = 1;
  const state = checkMiss(s, 3, 4, [0, 0, 0, 0]);
  assert.ok(hintMatch(state));
  assert.equal(playMatch(state, hintMatch(state)).state.status, 'won');
});
