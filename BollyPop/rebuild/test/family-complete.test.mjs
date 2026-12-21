import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMatch, hintMatch, playMatch } from '../public/colour-v2.mjs';

const labels = tile => [tile.text, ...(tile.packed ?? [])];
const mask = indices => indices.reduce((bits, i) => bits | (1 << i), 0);

// Treat positions as a 25-bit image. Mask out the left and right borders
// before expanding horizontally so successive rows cannot wrap.
const left = mask([0, 5, 10, 15, 20]);
const right = left << 4;
function component(start, colour) {
  let reached = 1 << start;
  while (true) {
    const sides = ((reached & ~left) >>> 1) | ((reached & ~right) << 1);
    const next = reached | (colour & (sides | (reached >>> 5) | (reached << 5)));
    if (next === reached) return reached;
    reached = next;
  }
}

function deck(sizes) {
  return sizes.map((n, i) => ({
    answer: 'answer ' + i,
    clues: Array.from({ length: n - 1 }, (_, j) => 'clue ' + i + '/' + j),
  }));
}

// Keep a ledger from the input deck, independent of group, kind, need,
// event size and the engine's traversal. Only relief can shorten a family.
function audit(initial, groups) {
  let state = initial;
  const live = groups.map(g => new Set([g.answer, ...g.clues]));
  const owner = new Map(live.flatMap((family, i) => [...family].map(text => [text, i])));
  function inspect(cells) {
    const masks = groups.map(() => 0);
    const seen = new Set();
    for (const [i, tile] of cells.entries()) {
      if (!tile) continue;
      const g = owner.get(tile.text);
      masks[g] |= 1 << i;
      for (const text of labels(tile)) {
        assert.ok(live[g].has(text) && !seen.has(text), 'missing, duplicated or foreign label ' + text);
        if (text === groups[g].answer) assert.equal(tile.text, text, 'answer must stay visible');
        seen.add(text);
      }
    }
    for (const [g, family] of live.entries()) {
      assert.ok(!family.size || (family.has(groups[g].answer) && family.size >= 2));
      for (const text of family) assert.ok(seen.has(text), 'label disappeared ' + text);
    }
    return masks;
  }

  inspect(initial.cells);
  return action => {
    let before = structuredClone(state.cells);
    const turn = playMatch(state, action);
    for (const event of turn.events) {
      const { type, indices, cells } = event;
      if (type === 'slide' || type === 'fall') {
        // A motion can move a stack but cannot give away any of its labels.
        const previous = new Map(before.filter(Boolean).map(t => [t.text, labels(t).sort()]));
        for (const tile of cells) {
          if (tile) assert.deepEqual(labels(tile).sort(), previous.get(tile.text));
        }
      } else if (type === 'power') {
        assert.deepEqual(cells, before);
      } else if (type === 'miss') {
        assert.equal(event.points, 0);
        assert.ok(indices.length <= 5);
        for (const i of indices) {
          assert.equal(cells[i], null);
          for (const text of labels(before[i])) assert.ok(live[owner.get(text)].delete(text));
        }
      } else if (type === 'merge' || type === 'pair' || type === 'blast') {
        const first = indices[0];
        const group = owner.get(before[first].text);
        const family = live[group];
        const colour = inspect(before)[group];
        const touching = component(first, colour);
        assert.equal(mask(indices), touching, 'burst must follow exactly one connected shape');
        assert.ok(indices.length >= 2 && new Set(indices).size === indices.length);
        const included = indices.flatMap(i => labels(before[i])).sort();
        assert.equal(event.size, included.length);
        if (touching !== colour) {
          assert.equal(type, 'merge', 'another piece of this colour is outside the shape');
          assert.equal(event.power, undefined);
          assert.ok(included.length < family.size);
          assert.deepEqual(labels(cells[first]).sort(), included);
          for (const i of indices.slice(1)) assert.equal(cells[i], null);
        } else {
          assert.equal(type, family.size === 2 ? 'pair' : 'blast');
          assert.deepEqual(included, [...family].sort());
          for (const i of indices) assert.equal(cells[i], null);
          family.clear();
        }
      }
      // Motion, power announcements and partial merges conserve all labels.
      inspect(cells);
      before = cells;
    }
    assert.deepEqual(turn.state.cells, before);
    const masks = inspect(turn.state.cells);
    const occupied = turn.state.cells.filter(Boolean).length;
    assert.equal(turn.state.remaining, occupied);
    assert.equal(turn.state.status === 'won', occupied === 0);
    for (const colour of masks) {
      if (!colour) continue;
      const first = 31 - Math.clz32(colour);
      assert.notEqual(component(first, colour), colour, 'a completed family remained after settling');
    }
    state = turn.state;
    return turn;
  };
}

test('all three-stack splits of 3–6 labels require the last stack, wherever the answer sits', () => {
  for (let size = 3; size <= 6; size++) {
    const [group] = deck([size]);
    for (let a = 1; a < size - 1; a++) {
      for (let b = 1; b < size - a; b++) {
        for (const answerSlot of [0, 1, 2]) {
          const clues = [...group.clues];
          const cells = Array(25).fill(null);
          for (const [i, count] of [a, b, size - a - b].entries()) {
            const answer = i === answerSlot;
            cells[20 + 2 * i] = { id: String(i), group: 0, need: size - 1,
              kind: answer ? 'answer' : 'clue', text: answer ? group.answer : clues.shift(),
              packed: clues.splice(0, count - 1) };
          }
          const step = audit({ cells, best: [1], score: 0, moves: 0, streak: 0, movesLeft: 20,
            remaining: 3, power: null, lives: 5, status: 'playing' }, [group]);
          const partial = step({ a: 22, b: 21 });
          assert.deepEqual(partial.events.map(e => e.type), ['slide', 'merge']);
          assert.equal(partial.state.power, null);
          const final = step({ direction: 'right' });
          assert.equal(final.state.status, 'won');
          assert.equal(final.state.power, [null, 'wave', 'tide', 'monsoon'][size - 3]);
        }
      }
    }
  }
});

test('a real lost life shortens a packed family and the next clear counts surviving labels only', () => {
  const groups = deck([5, 5, 5, 5, 5]);
  const step = audit(createMatch(groups, 1, 2), groups);
  step({ a: 8, b: 7 });
  step({ a: 22, b: 21 });
  for (let i = 0; i < 19; i++) step({ a: 17, b: 18 });
  const relief = step({ a: 17, b: 18 });
  assert.equal(relief.state.lives, 4);
  assert.equal(relief.events.find(e => e.type === 'miss').indices.length, 5);
  const final = step({ a: 21, b: 16 });
  const blast = final.events.find(e => e.type === 'blast');
  assert.equal(blast.indices.length, 2);
  assert.equal(blast.size, 3);
  assert.equal(final.state.power, null);
});

test('seeded cascades and power pulls account for every original label before each clear', () => {
  const directions = ['left', 'up', 'right', 'down'];
  const shapes = [[2, 6, 4, 3, 2, 2, 2, 2, 2], [6, 6, 6, 4, 3], [5, 5, 5, 5, 5]];
  const paths = new Set();
  for (let seed = 0; seed < 48; seed++) {
    const groups = deck(shapes[seed % shapes.length]);
    let s = createMatch(groups, seed, seed + 1);
    const step = audit(s, groups);
    for (let i = 0; i < 64 && s.status === 'playing'; i++) {
      const action = i === 0 ? { direction: directions[seed % 4] }
        : s.power ? { power: true } : hintMatch(s);
      const { state, events } = step(action);
      let motion;
      for (const e of events) {
        if (e.type === 'fall' || e.type === 'slide') motion = e.type;
        if (e.type === 'merge' || e.type === 'blast') paths.add(motion + '-' + e.type);
        if (action.power && e.type === 'blast' && e.size > e.indices.length) paths.add('packed power');
      }
      s = state;
    }
    assert.equal(s.status, 'won', 'seed ' + seed);
    assert.equal(s.lives, 5);
  }
  assert.deepEqual(paths, new Set(['slide-merge', 'slide-blast', 'fall-merge', 'fall-blast', 'packed power']));
});
