import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getLegacyGroups as getGroups } from '../public/match-bank.mjs';
import { createMatch, hintMatch, moveLimit, playMatch } from '../public/colour-v2.mjs';

const opening = [2, 6, 4, 3, 2, 2, 2, 2, 2];
const groups = (sizes = opening) => sizes.map((size, group) => ({
  answer: 'actor ' + group,
  clues: Array.from({ length: size - 1 }, (_, j) => 'film ' + group + '-' + j),
}));
const start = (seed = 27, level = 1, sizes) => createMatch(groups(sizes), seed, level);
const next = (s, action = hintMatch(s)) => playMatch(s, action).state;
const adjacent = (a, b) => Math.abs(Math.floor(a / 5) - Math.floor(b / 5)) + Math.abs(a % 5 - b % 5) === 1;

// First index in each family is the answer. Sparse boards model endgames.
function fixture(...families) {
  const cells = Array(25).fill(null);
  for (const [group, indices] of families.entries()) {
    for (const [index, seat] of indices.entries()) {
      assert.equal(cells[seat], null);
      cells[seat] = { id: group + '-' + index, group, text: 'card ' + seat,
        kind: index === 0 ? 'answer' : 'clue', need: indices.length - 1 };
    }
  }
  const best = families.map(indices => Math.max(...indices.map(i => reachable(indices, i))));
  const state = { ...start(), best, cells, remaining: cells.filter(Boolean).length };
  playable(state);
  return state;
}

function reachable(indices, first) {
  const connected = new Set([first]);
  for (const i of connected) {
    for (const j of indices) if (adjacent(i, j)) connected.add(j);
  }
  return connected.size;
}

const labels = tile => [tile.text, ...(tile.packed ?? [])];
const contents = cells => cells.filter(Boolean).flatMap(labels).sort();

function playable(s) {
  const tiles = s.cells.filter(Boolean);
  assert.equal(tiles.length, s.remaining);
  assert.equal(new Set(tiles.map(t => t.id)).size, s.remaining);
  assert.equal(new Set(contents(tiles)).size, contents(tiles).length);
  for (const group of new Set(tiles.map(t => t.group))) {
    const indices = s.cells.flatMap((t, i) => t?.group === group ? [i] : []);
    assert.equal(indices.filter(i => s.cells[i].kind === 'answer').length, 1);
    const total = indices.flatMap(i => labels(s.cells[i])).length;
    assert.ok(indices.every(i => s.cells[i].need === total - 1));
    assert.ok(reachable(indices, indices[0]) < indices.length, 'no free clear');
  }
  if (s.status === 'playing') {
    const { a, b } = hintMatch(s);
    assert.ok(s.cells[a] && adjacent(a, b));
    assert.notEqual(s.cells[a].group, s.cells[b]?.group);
  }
}

// Derive every animation frame independently from the preceding one. A
// partial burst must conserve every visible and absorbed label. A final
// removal must be the entire colour in one edge-connected shape.
function verifyTurn(s, action) {
  const { events, state } = playMatch(s, action);
  assert.equal(state.moves, s.moves + 1);
  assert.equal(state.score, s.score + events.reduce((n, e) => n + (e.points ?? 0), 0));
  let before = s.cells;
  for (const event of events) {
    const { indices, type, cells, moves } = event;
    assert.equal(indices.length, new Set(indices).size);
    const expected = [...before];
    if (type === 'slide' || type === 'fall') {
      assert.equal(new Set(moves.map(m => m.from)).size, moves.length);
      assert.deepEqual(indices, moves.map(m => m.to));
      for (const { from } of moves) expected[from] = null;
      for (const { from, to } of moves) {
        assert.ok(before[from] && !expected[to]);
        expected[to] = before[from];
        if (type === 'fall') assert.ok(to > from && from % 5 === to % 5);
      }
    } else if (type === 'power') {
      assert.equal(event.points, event.combo * 50);
      assert.equal(before[indices[0]].kind, 'answer');
    } else if (type === 'merge') {
      const [first, ...absorbed] = indices;
      const survivor = cells[first];
      assert.ok(absorbed.length);
      assert.equal(reachable(indices, first), indices.length);
      assert.ok(indices.every(i => before[i].group === survivor.group));
      assert.ok(absorbed.every(i => before[i].kind === 'clue'));
      assert.equal(survivor.id, before[first].id);
      assert.equal(event.points, absorbed.length * 10);
      assert.deepEqual(labels(survivor).sort(), indices.flatMap(i => labels(before[i])).sort());
      assert.equal(event.size, labels(survivor).length);
      assert.ok(event.size < survivor.need + 1);
      assert.equal(event.power, undefined);
      expected[first] = survivor;
      for (const i of absorbed) expected[i] = null;
      assert.deepEqual(contents(cells), contents(before));
    } else {
      assert.ok(type === 'blast' || type === 'pair', type + ' seed ' + s.seed);
      assert.equal(type === 'pair', event.size === 2);
      assert.equal(event.size, indices.flatMap(i => labels(before[i])).length);
      const actor = before[indices[0]];
      assert.equal(actor.kind, 'answer');
      assert.equal(reachable(indices, indices[0]), indices.length);
      assert.equal(indices.length, before.filter(t => t?.group === actor.group).length);
      for (const i of indices) {
        assert.equal(before[i].group, actor.group);
        expected[i] = null;
      }
    }
    assert.deepEqual(cells, expected);
    before = cells;
  }
  assert.deepEqual(state.cells, before);
  return state;
}

test('Lagaan and Aamir teach the pair, then Darr joins all four other films and SRK', () => {
  const s = createMatch(getGroups('bollywood', 1), 6);
  assert.equal(s.cells[0].text, 'Lagaan');
  assert.equal(s.cells[2].text, 'Aamir Khan');
  assert.deepEqual([12, 3, 7, 11, 13, 17].map(i => s.cells[i].text),
    ['SRK', 'Darr', 'Swades', 'DDLJ', 'Chak De! India', 'My Name Is Khan']);
  assert.ok([12, 3, 7, 11, 13, 17].every(i => s.cells[i].group === 1));
  assert.deepEqual(hintMatch(s), { a: 2, b: 1 });
  assert.deepEqual(hintMatch(s, 12), { a: 3, b: 8 });
  const pair = playMatch(s, hintMatch(s));
  assert.deepEqual(pair.events.map(e => e.type), ['slide', 'pair']);
  assert.deepEqual(pair.events[1].indices, [1, 0]);
  assert.equal(pair.state.score, 10);
  assert.equal(pair.state.remaining, 23);
  assert.equal(pair.state.power, null);
  assert.deepEqual(hintMatch(pair.state), { a: 3, b: 8 });
  const blast = playMatch(pair.state, hintMatch(pair.state));
  assert.deepEqual(blast.events.map(e => e.type), ['slide', 'blast', 'fall']);
  assert.deepEqual(new Set(blast.events[1].indices), new Set([7, 8, 11, 12, 13, 17]));
  assert.equal(blast.events[1].power, 'monsoon');
  assert.equal(blast.state.power, 'monsoon');
  assert.equal(blast.state.remaining, 17);
  assert.equal(blast.state.lives, 5);
  assert.equal(blast.state.movesLeft, moveLimit);
  playable(blast.state);
});

test('first two hints are stable across tutorial seeds and always leave a power to try', () => {
  for (const topic of ['bollywood', 'cricket', 'politics']) {
    const families = getGroups(topic, 1);
    for (let seed = 0; seed < 128; seed++) {
      const s = createMatch(families, seed);
      playable(s);
      assert.deepEqual(hintMatch(s), { a: 2, b: 1 });
      const pair = next(s);
      assert.equal(pair.remaining, 23);
      assert.deepEqual(hintMatch(pair), { a: 3, b: 8 });
      const blast = next(pair);
      assert.equal(blast.remaining, topic === 'bollywood' ? 17 : 18);
      assert.equal(blast.power, topic === 'bollywood' ? 'monsoon' : 'tide');
    }
  }
});

test('five joined films wait for their actor, with turns allowed in the final shape', () => {
  const s = fixture([23, 0, 1, 6, 7, 12]);
  const diagonal = playMatch(s, { a: 23, b: 18 });
  assert.deepEqual(diagonal.events.map(e => e.type), ['slide']);
  assert.equal(diagonal.state.remaining, 6);
  assert.equal(diagonal.state.score, 0);
  assert.equal(diagonal.state.movesLeft, moveLimit - 1);
  const win = verifyTurn(diagonal.state, { a: 18, b: 13 });
  assert.equal(win.status, 'won');
  assert.equal(win.remaining, 0);
  assert.equal(win.stars, 3);
  assert.equal(hintMatch(win), null);
  assert.deepEqual(playMatch(win, { direction: 'up' }), { state: win, events: [] });
});

test('only orthogonal neighbours trade or move into gaps, including across different colours and roles', () => {
  const s = fixture([0, 20], [5, 4], [24, 1]);
  for (const action of [{ a: 0, b: 20 }, { a: 4, b: 5 }, { a: 0, b: 6 }, { a: 2, b: 1 }]) {
    const result = playMatch(s, action);
    assert.equal(result.state, s);
    assert.equal(result.events[0].type, 'invalid');
  }
  const trade = playMatch(s, { a: 0, b: 1 });
  assert.deepEqual(trade.events[0].moves, [{ from: 0, to: 1 }, { from: 1, to: 0 }]);
  assert.equal(trade.state.cells[0], s.cells[1]);
  assert.equal(trade.state.cells[1], s.cells[0]);
  const shift = playMatch(trade.state, { a: 1, b: 2 });
  assert.deepEqual(shift.events[0].moves, [{ from: 1, to: 2 }]);
  assert.equal(shift.state.cells[2], s.cells[0]);
  assert.equal(shift.state.cells[1], null);
  assert.equal(shift.state.lives, 5);
  assert.equal(shift.state.movesLeft, moveLimit - 2);
  assert.equal(shift.state.score, 0);
});

test('a partial burst refills moves once, and relocating its survivor cannot repeat the award', () => {
  const s = { ...fixture([20, 22, 24]), movesLeft: 1 };
  const merged = next(s, { a: 22, b: 21 });
  assert.equal(merged.movesLeft, moveLimit);
  assert.equal(merged.best[0], 2);
  assert.equal(merged.lives, 5);
  assert.equal(merged.remaining, 2);
  assert.equal(merged.score, 10);
  const back = next(next(merged, { a: 20, b: 21 }), { a: 21, b: 20 });
  assert.equal(back.best[0], 2);
  assert.equal(back.movesLeft, moveLimit - 2);
  assert.equal(back.score, merged.score);
  assert.deepEqual(back.cells, merged.cells);
  const pair = next({ ...fixture([0, 2]), movesLeft: 1 }, { a: 2, b: 1 });
  assert.equal(pair.lives, 5);
  assert.equal(pair.movesLeft, moveLimit);
});

test('full swipes rotate exactly one cell in each direction before checking connectivity', () => {
  const s = start(13, 7);
  for (const direction of ['left', 'right', 'up', 'down']) {
    const { events } = playMatch(s, { direction });
    assert.equal(events[0].type, 'slide');
    assert.equal(events[0].moves.length, 25);
    for (let i = 0; i < 25; i++) {
      const row = Math.floor(i / 5) * 5;
      const to = { left: row + (i + 4) % 5, right: row + (i + 1) % 5,
        up: (i + 20) % 25, down: (i + 5) % 25 };
      assert.equal(events[0].cells[to[direction]], s.cells[i]);
    }
    verifyTurn(s, { direction });
  }
});

test('partial swipes compress in order, detect a cross-lane clear and ignore unchanged boards', () => {
  const s = fixture([3, 14]);
  const left = playMatch(s, { direction: 'left' });
  assert.deepEqual(left.events[0].moves, [{ from: 3, to: 0 }, { from: 14, to: 10 }]);
  assert.equal(next(left.state, { direction: 'left' }), left.state);
  assert.equal(next(left.state, { direction: 'down' }).status, 'won');
  const cross = playMatch(fixture([4, 5]), { direction: 'right' });
  assert.deepEqual(cross.events.map(e => e.type), ['slide', 'pair']);
  assert.deepEqual(cross.events[1].indices, [4, 9]);
});

test('simultaneous groups clear before gravity, then cascades repeat until the board is stable', () => {
  const double = playMatch(fixture([0, 2], [1, 3]), { a: 2, b: 1 });
  assert.deepEqual(double.events.map(e => e.type), ['slide', 'pair', 'pair']);
  assert.equal(double.state.status, 'won');
  const s = fixture([10, 20], [5, 21], [1, 22]);
  const action = { a: 20, b: 15 };
  const result = playMatch(s, action);
  assert.deepEqual(result.events.map(e => e.type), ['slide', 'pair', 'fall', 'pair', 'fall', 'pair']);
  const win = verifyTurn(s, action);
  assert.equal(win.status, 'won');
  assert.equal(win.score, 10 + 20 + 30 + 500);
  assert.equal(win.moves, 1);
  assert.equal(win.stars, 3);
});

test('four, five and six connected tiles earn one, two or three physical pulls', () => {
  for (const [power, count] of [['wave', 1], ['tide', 2], ['monsoon', 3]]) {
    const s = fixture([...Array.from({ length: count + 2 }, (_, i) => i), 10],
      [20, 24], [15, 21], [16, 22], [17, 23]);
    assert.equal(next(s, { power: true }), s);
    const ready = verifyTurn(s, { a: 10, b: 5 });
    assert.equal(ready.power, power);
    for (const action of [{ power: 'monsoon' }, { power: false }, { power: true, a: 0 }]) {
      assert.equal(next(ready, action), ready);
    }
    const { events } = playMatch(ready, { power: true });
    const pulls = events.filter(e => e.type === 'power');
    assert.equal(pulls.length, count);
    for (const [i, event] of pulls.entries()) {
      assert.equal(event.combo, i + 1);
      assert.equal(event.power, power);
      assert.equal(events[events.indexOf(event) + 1].type, 'slide');
    }
    const cleared = verifyTurn(ready, { power: true });
    assert.equal(cleared.power, null);
    assert.equal(cleared.moves, ready.moves + 1);
    assert.equal(cleared.lives, ready.lives);
    assert.equal(next(cleared, { power: true }), cleared);
  }
});

test('a stronger power is kept, physical attraction never duplicates displaced tiles or refills itself', () => {
  const soon = { ...fixture([0, 1, 2, 10], [20, 24]), power: 'monsoon' };
  assert.equal(next(soon, { a: 10, b: 5 }).power, 'monsoon');
  const s = { ...fixture([0, 2, 3, 4], [1, 10, 11, 15, 24]), power: 'wave' };
  const before = structuredClone(s);
  const cleared = verifyTurn(s, { power: true });
  assert.equal(cleared.remaining, 2);
  assert.deepEqual(contents(cleared.cells), contents(s.cells.filter(t => t?.group === 1)));
  assert.equal(cleared.power, null);
  assert.deepEqual(s, before);
  playable(cleared);
  const last = { ...fixture([0, 24]), power: 'monsoon' };
  const finish = verifyTurn(last, { power: true });
  assert.equal(finish.status, 'won');
  assert.equal(finish.score, 50 + 10 + 500);
});

test('seed replay, selected-colour hints and global hints solve dense and sparse boards without a miss', () => {
  const shapes = [opening, [6, 6, 6, 5, 2], [6, 5, 4, 4, 6], [5, 5, 5, 5, 5],
    [3, ...Array(11).fill(2)]];
  const layouts = new Set();
  for (let seed = 0; seed < 200; seed++) {
    const level = seed + 2;
    const shape = shapes[seed % shapes.length];
    const initial = start(seed, level, shape);
    const untouched = structuredClone(initial);
    layouts.add(initial.cells.findIndex(t => t.id === '0-0'));
    const moves = [];
    let s = initial;
    playable(s);
    while (s.status === 'playing' && moves.length < 256) {
      // Stay with the same colour until it clears, even if its actor moves.
      const focus = Math.min(...s.cells.filter(Boolean).map(t => t.group));
      const selected = seed % 3 === 0 ? s.cells.findIndex(t => t?.group === focus && t.kind === 'answer') : -1;
      const action = !s.moves ? { direction: ['left', 'up', 'right', 'down'][seed % 4] }
        : s.power && seed % 2 ? { power: true } : hintMatch(s, selected);
      if ('a' in action && selected >= 0) assert.equal(s.cells[action.a].group, s.cells[selected].group);
      s = verifyTurn(s, action);
      moves.push(action);
      assert.equal(s.lives, 5);
      playable(s);
    }
    assert.equal(s.status, 'won', 'seed ' + seed);
    assert.equal(s.stars, 3);
    assert.equal(s.remaining, 0);
    assert.deepEqual(initial, untouched);
    const transcript = JSON.parse(JSON.stringify(moves));
    const replayed = transcript.reduce(next, start(seed, level, shape));
    assert.deepEqual(replayed, s);
  }
  assert.ok(layouts.size > 20);
});

test('invalid actions preserve the input state, invalid decks and seeds are rejected', () => {
  const s = start();
  for (const action of [null, {}, { a: 0, b: 0 }, { a: 25, b: 1 }, { a: 3, b: 12 },
    { direction: 'diagonal' }, { direction: 'constructor' }]) {
    const result = playMatch(s, action);
    assert.equal(result.state, s);
    assert.equal(result.events[0].type, 'invalid');
  }
  assert.throws(() => createMatch(groups([2, 2]), 1), /25/);
  assert.throws(() => createMatch(groups([2, 7]), 1), /five/);
  assert.throws(() => createMatch(groups([2, 1]), 1), /five/);
  assert.throws(() => createMatch([{ answer: 'Only', clues: ['ONLY'] }], 1), /Duplicate/);
  assert.throws(() => createMatch(groups(), NaN), /seed/);
  assert.throws(() => createMatch(groups(), 1, 0), /level/);
});

test('touching SRK and DDLJ bursts their cluster immediately, then Darr completes a six-tile Monsoon', () => {
  const s = createMatch(getGroups('bollywood', 1), 6);
  const saved = structuredClone(s);
  const { state, events } = playMatch(s, { a: 11, b: 12 });
  const merge = events[1];
  assert.equal(merge?.type, 'merge');
  assert.equal(merge.size, 5);
  assert.deepEqual(new Set(merge.indices), new Set([7, 11, 12, 13, 17]));
  const [first, ...absorbed] = merge.indices;
  const survivor = merge.cells[first];
  assert.equal(survivor.text, 'SRK');
  assert.equal(survivor.need, 5);
  assert.deepEqual(new Set(survivor.packed), new Set(['Swades', 'DDLJ', 'Chak De! India', 'My Name Is Khan']));
  assert.ok(absorbed.every(i => merge.cells[i] === null));
  assert.ok(merge.points > 0);
  assert.equal(state.movesLeft, moveLimit);
  assert.deepEqual(s, saved);
  let current = state;
  for (let i = 0; i < 12; i++) {
    const actor = current.cells.findIndex(t => t?.text === 'SRK');
    assert.ok(actor >= 0);
    const result = playMatch(current, hintMatch(current, actor));
    const final = result.events.find(e => e.type === 'blast' && e.size === 6);
    if (final) {
      assert.equal(final.power, 'monsoon');
      assert.equal(final.indices.length, 2);
      assert.equal(result.state.cells.some(t => t?.group === 1), false);
      return;
    }
    current = result.state;
  }
  assert.fail('the last film should clear its packed family');
});

test('two clues merge without the answer, keep their labels and remain movable', () => {
  const s = fixture([24, 20, 22]);
  const first = playMatch(s, { a: 22, b: 21 });
  assert.deepEqual(first.events.map(e => e.type), ['slide', 'merge']);
  const merged = first.events[1];
  const root = merged.cells[merged.indices[0]];
  assert.equal(root.kind, 'clue');
  assert.deepEqual([root.text, ...root.packed].sort(), ['card 20', 'card 22']);
  assert.equal(first.state.remaining, 2);
  assert.equal(merged.size, 2);
  const moved = playMatch(first.state, { a: merged.indices[0], b: merged.indices[0] - 5 });
  assert.deepEqual(moved.events.map(e => e.type), ['slide']);
  assert.deepEqual(moved.state.cells[merged.indices[0] - 5], root);
});

test('two disjoint contacts merge on a swipe and their survivors trigger a full Wave after gravity', () => {
  const s = fixture([0, 2, 24, 22]);
  const action = { direction: 'left' };
  const { events } = playMatch(s, action);
  assert.deepEqual(events.map(e => e.type), ['slide', 'merge', 'merge', 'fall', 'blast']);
  assert.deepEqual(events.filter(e => e.size).map(e => e.size), [2, 2, 4]);
  assert.equal(events[4].indices.length, 2);
  assert.equal(events[4].power, 'wave');
  assert.equal(verifyTurn(s, action).status, 'won');
});

test('sliding an existing edge intact is quiet until its tiles are deliberately swapped', () => {
  const s = fixture([0, 1, 24]);
  const right = playMatch(s, { direction: 'right' });
  assert.deepEqual(right.events.map(e => e.type), ['slide']);
  assert.equal(right.state.score, 0);
  const swapped = playMatch(right.state, { a: 3, b: 4 });
  assert.deepEqual(swapped.events.map(e => e.type), ['slide', 'merge', 'fall', 'blast']);
  assert.equal(swapped.events[1].size, 2);
  assert.equal(swapped.events[3].size, 3);
  assert.equal(swapped.state.status, 'won');
});
