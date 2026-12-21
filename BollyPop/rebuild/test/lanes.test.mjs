import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getGroups } from '../public/match-bank.mjs';
import { createMatch, hintMatch, moveLimit, playMatch, slideTarget, turnLimit } from '../public/match-engine.mjs';

const topics = ['bollywood', 'cricket', 'politics'];
const directions = ['left', 'right', 'up', 'down'];
const starter = (seed = 6) => createMatch(getGroups('bollywood', 1), seed, 1);
const row = i => Math.floor(i / 5);
const distance = (a, b) => Math.abs(row(a) - row(b)) + Math.abs(a % 5 - b % 5);
const labels = t => [t.text, ...(t.packed ?? [])];

// Sparse endgames. The first square of each family holds the answer.
function board(...families) {
  const cells = Array(25).fill(null);
  for (const [group, seats] of families.entries()) {
    for (const [i, seat] of seats.entries()) {
      assert.equal(cells[seat], null);
      cells[seat] = { id: String(seat), text: 'tile ' + seat, group,
        need: seats.length - 1, kind: i ? 'clue' : 'answer' };
    }
  }
  const remaining = families.flat().length;
  return { ...starter(), level: 2, initial: remaining, remaining, cells, best: families.map(() => 1) };
}

// Independent of slideTarget. Walk every square in motion order, so a
// following tile may use the space just vacated by the tile ahead of it.
function verifyMotion(before, event, single) {
  const cells = [...before];
  if (single) assert.equal(event.moves.length, 1);
  for (const { from, to } of event.moves) {
    assert.ok(cells[from] && from !== to);
    assert.ok(row(from) === row(to) || from % 5 === to % 5);
    if (event.type === 'fall') assert.ok(to > from && from % 5 === to % 5);
    const step = (to - from) / distance(from, to);
    const moving = cells[from];
    cells[from] = null;
    for (let i = from + step; ; i += step) {
      assert.equal(cells[i], null, 'a tile was crossed or exchanged');
      if (i === to) break;
      if (single) {
        assert.ok(!cells.some((t, j) => t?.group === moving.group && distance(i, j) === 1),
          'a tile went past its first side contact');
      }
    }
    cells[to] = moving;
  }
  assert.deepEqual(event.cells, cells);
}

function verifyTurn(s, action) {
  const turn = playMatch(s, action);
  assert.equal(turn.state.moves, s.moves + 1);
  let before = s.cells;
  for (const event of turn.events) {
    const { type, indices } = event;
    if (type === 'slide' || type === 'fall') {
      verifyMotion(before, event, !action.direction && type === 'slide');
    } else if (type === 'power') {
      assert.deepEqual(event.cells, before);
      assert.equal(before[indices[0]].kind, 'answer');
    } else if (type === 'miss') {
      assert.equal(event.points, 0);
      assert.ok(indices.length <= 5);
      for (const [i, tile] of event.cells.entries()) {
        assert.equal(tile?.id, indices.includes(i) ? undefined : before[i]?.id);
      }
    } else {
      const [root] = indices;
      const group = before[root].group;
      const family = before.flatMap((t, i) => t?.group === group ? [i] : []);
      const reached = new Set([root]);
      for (const i of reached) for (const j of family) if (distance(i, j) === 1) reached.add(j);
      assert.deepEqual(new Set(indices), reached);
      const contents = indices.flatMap(i => labels(before[i])).sort();
      assert.equal(event.size, contents.length);
      if (reached.size < family.length) {
        assert.equal(type, 'merge');
        assert.equal(event.power, undefined);
        assert.deepEqual(labels(event.cells[root]).sort(), contents);
      } else {
        assert.equal(type, contents.length === 2 ? 'pair' : 'blast');
        assert.ok(indices.every(i => !event.cells[i]));
      }
    }
    before = event.cells;
  }
  assert.deepEqual(before, turn.state.cells);
  assert.equal(before.filter(Boolean).length, turn.state.remaining);
  return turn;
}

test('fresh gaps reserve whole families and both tutorial slides stay open', () => {
  for (const topic of topics) {
    for (const seed of [0, 1, 6, 19, 1234, 0xffffffff]) {
      const s = createMatch(getGroups(topic, 1), seed);
      const film = topic === 'bollywood';
      assert.deepEqual(s.cells.flatMap((t, i) => t ? [] : [i]), film ? [1, 4, 6, 8, 9] : [1, 4, 6, 8, 9, 14]);
      assert.equal(s.initial, film ? 20 : 19);
      assert.deepEqual(hintMatch(s), { a: 2, b: 1 });
      const pair = verifyTurn(s, hintMatch(s)).state;
      assert.equal(pair.remaining, s.initial - 2);
      assert.equal(pair.score, 10);
      assert.equal(pair.cells[8], null);
      assert.equal(pair.cells[3], s.cells[3]);
      assert.deepEqual(hintMatch(pair), { a: 3, b: 8 });
      const blast = verifyTurn(pair, hintMatch(pair)).state;
      assert.equal(blast.remaining, 12);
      assert.equal(blast.power, film ? 'monsoon' : 'tide');
      assert.equal(blast.score, film ? 260 : 210);
    }
  }
});

test('preview clips to the last reachable gap while invalid inputs cost nothing', () => {
  const s = board([0, 24], [2, 10]);
  for (const [a, b, preview] of [
    [0, 2, 1], [0, 4, 1], [0, 20, 5], [1, 0, -1], [0, 6, -1], [0, 0, -1],
    [10, 9, -1], [0, -1, -1], [0, 25, -1], [0, 1.5, -1], [undefined, 1, -1],
  ]) {
    assert.equal(slideTarget(s, a, b), preview);
    const turn = playMatch(s, { a, b });
    assert.equal(turn.state, s);
    assert.equal(turn.events[0].type, 'invalid');
  }
  const t = starter();
  for (const a of [11, 13, 17, 7]) {
    assert.equal(slideTarget(t, a, 12), -1);
    assert.equal(playMatch(t, { a, b: 12 }).state, t);
  }
  assert.equal(playMatch(t, { a: 3, b: 2 }).state, t);
  assert.equal(playMatch(t, { power: true }).state, t);
});

test('one move crosses several empty squares, stopping at the first same-colour contact', () => {
  const s = board([0, 24]);
  const long = verifyTurn(s, { a: 0, b: 4 });
  assert.deepEqual(long.events.map(e => e.type), ['slide']);
  assert.deepEqual(long.events[0].moves, [{ from: 0, to: 4 }]);
  assert.equal(long.state.movesLeft, moveLimit - 1);
  for (const [s, b, stop] of [[board([0, 7]), 4, 2], [board([0, 11]), 20, 10],
    [board([24, 17]), 20, 22], [board([24, 13]), 4, 14]]) {
    const a = s.cells.findIndex(t => t?.kind === 'answer');
    assert.equal(slideTarget(s, a, b), stop);
    assert.equal(playMatch(s, { a, b }).state, s);
    const win = verifyTurn(s, { a, b: stop }).state;
    assert.equal(win.status, 'won');
    assert.equal(hintMatch(win), null);
    assert.equal(slideTarget(win, a, b), -1);
  }
});

test('whole-board swipes preserve lane order and never rotate blocked rows', () => {
  const s = board([0, 24], [1, 22]);
  const right = verifyTurn(s, { direction: 'right' });
  assert.deepEqual(right.events[0].moves, [{ from: 1, to: 4 }, { from: 0, to: 3 }, { from: 22, to: 23 }]);
  assert.equal(playMatch(right.state, { direction: 'right' }).state, right.state);
  for (const direction of directions) verifyTurn(starter(), { direction });
  const full = { ...s, cells: Array(25).fill(s.cells[0]), remaining: 25 };
  for (const direction of directions) assert.equal(playMatch(full, { direction }).state, full);
});

test('a packed SRK still needs Darr, and Monsoon only makes clear-path slides', () => {
  const s = starter();
  const partial = verifyTurn(s, { a: 7, b: 6 });
  assert.deepEqual(partial.events.map(e => e.type), ['slide', 'merge', 'fall']);
  assert.equal(partial.state.power, null);
  assert.equal(partial.state.remaining, 16);
  assert.equal(partial.state.cells[17].text, 'SRK');
  assert.equal(partial.state.cells[17].packed.length, 4);
  const opened = verifyTurn(partial.state, { a: 12, b: 7 }).state;
  const final = verifyTurn(opened, { a: 17, b: 12 });
  const blast = final.events.find(e => e.type === 'blast');
  assert.equal(blast.size, 6);
  assert.equal(blast.indices.length, 2);
  assert.equal(final.state.power, 'monsoon');
  const power = verifyTurn(final.state, { power: true });
  assert.deepEqual(power.events.filter(e => e.type === 'power').map(e => e.combo), [1, 2, 3]);
  assert.equal(power.state.power, null);
  assert.equal(power.state.lives, 5);
});

test('twenty unproductive moves lose a life without relocating survivors or stranding clues', () => {
  let s = starter();
  for (let n = 0; n < moveLimit; n++) {
    const action = n % 2 ? { a: 4, b: 3 } : { a: 3, b: 4 };
    s = verifyTurn(s, action).state;
    assert.equal(s.lives, n === moveLimit - 1 ? 4 : 5);
  }
  assert.equal(s.remaining, 15);
  assert.equal(s.score, 0);
  assert.equal(s.movesLeft, moveLimit);
  while (s.status === 'playing' && s.moves < 100) s = verifyTurn(s, hintMatch(s)).state;
  assert.equal(s.status, 'won');
  assert.equal(s.stars, 2);
});

test('clear and life-loss refills follow the same allowance at every difficulty', () => {
  assert.equal(turnLimit(1), 20);
  assert.equal(turnLimit(1000), 8);
  for (let level = 1; level < 1000; level++) {
    const step = turnLimit(level) - turnLimit(level + 1);
    assert.ok(step === 0 || step === 1);
  }
  for (const level of [1, 77, 78, 250, 501, 924, 925, 1000]) {
    let s = { ...starter(), level, movesLeft: turnLimit(level) };
    for (let i = 0; i < turnLimit(level); i++) {
      s = verifyTurn(s, i % 2 ? { a: 4, b: 3 } : { a: 3, b: 4 }).state;
    }
    assert.equal(s.lives, 4);
    assert.equal(s.movesLeft, turnLimit(level));
    const opened = { ...starter(), level, movesLeft: 1 };
    const pair = verifyTurn(opened, { a: 2, b: 1 }).state;
    assert.equal(pair.movesLeft, turnLimit(level));
    assert.equal(pair.lives, 5);
  }
});

test('all 3,000 seeded games have progressive spacing, complete families and full-life hint solutions', () => {
  const quarters = Array.from({ length: 4 }, () => ({ gaps: 0, spacing: 0, moves: 0 }));
  for (const [campaign, topic] of topics.entries()) {
    const layouts = new Set();
    for (let level = 1; level <= 1000; level++) {
      const seed = 1000 * campaign + level;
      const groups = getGroups(topic, level);
      const s = createMatch(groups, seed, level);
      const tiles = s.cells.filter(Boolean);
      const quarter = Math.floor((level - 1) / 250);
      const stats = quarters[quarter];
      assert.ok(25 - s.initial >= 5 - quarter && 25 - s.initial <= 6 - quarter);
      assert.equal(s.initial, tiles.length);
      assert.equal(s.movesLeft, turnLimit(level));
      assert.equal(s.remaining, tiles.length);
      stats.gaps += 25 - tiles.length;
      layouts.add(tiles.map(t => t.text).sort().join('\n'));
      for (const group of new Set(tiles.map(t => t.group))) {
        const family = s.cells.flatMap((t, i) => t?.group === group ? [i] : []);
        assert.deepEqual(family.map(i => s.cells[i].text).sort(), [groups[group].answer, ...groups[group].clues].sort());
        for (const i of family) {
          const nearest = Math.min(...family.filter(j => j !== i).map(j => distance(i, j)));
          if (level !== 1 || group !== 1) assert.ok(nearest > 1);
          stats.spacing += nearest / tiles.length;
        }
      }
      let state = s;
      const actions = [];
      while (state.status === 'playing' && state.moves < 256) {
        const hint = hintMatch(state);
        assert.ok(hint && state.cells[hint.a] && !state.cells[hint.b]);
        assert.equal(slideTarget(state, hint.a, hint.b), hint.b);
        actions.push(hint);
        state = playMatch(state, hint).state;
        assert.equal(state.moves, actions.length);
        assert.ok(state.movesLeft > 0 && state.movesLeft <= turnLimit(level));
        assert.equal(state.lives, 5);
      }
      assert.equal(state.status, 'won', topic + ' ' + level);
      stats.moves += state.moves;
      const replay = actions.reduce((current, action) => playMatch(current, action).state, createMatch(groups, seed, level));
      assert.deepEqual(replay, state);
    }
    assert.equal(layouts.size, 1000);
  }
  for (let i = 1; i < 4; i++) {
    assert.ok(quarters[i].gaps < quarters[i - 1].gaps);
    assert.ok(quarters[i].spacing > quarters[i - 1].spacing);
    assert.ok(quarters[i].moves > quarters[i - 1].moves);
  }
});

test('hints recover from seeded manual detours and power paths never cross another tile', () => {
  let seed = 157;
  function pick(n) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor(seed * n / 0x100000000);
  }
  for (const level of [1, 249, 250, 251, 500, 501, 750, 751, 998, 1000]) {
    for (const topic of topics) {
      let s = createMatch(getGroups(topic, level), pick(0xffffffff), level);
      for (let i = 0; i < 8 && s.status === 'playing'; i++) {
        const legal = [];
        for (const [a, tile] of s.cells.entries()) {
          if (!tile) continue;
          for (let b = 0; b < 25; b++) {
            if (slideTarget(s, a, b) === b) legal.push({ a, b });
          }
        }
        for (const direction of directions) {
          if (playMatch(s, { direction }).state !== s) legal.push({ direction });
        }
        s = verifyTurn(s, legal[pick(legal.length)]).state;
      }
      while (s.status === 'playing' && s.moves < 256) {
        const action = s.power ? { power: true } : hintMatch(s, pick(25));
        s = verifyTurn(s, action).state;
        assert.ok(s.movesLeft > 0 && s.movesLeft <= turnLimit(level));
      }
      assert.equal(s.status, 'won');
      // Eight arbitrary moves can exhaust the tightest allowance.
      assert.ok(s.lives >= 4);
    }
  }
});
