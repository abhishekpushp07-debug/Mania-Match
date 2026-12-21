// @ts-check
// Pure, seed-replayable content board. Only fresh turn arrays are mutated.
// New side contacts merge. One visible tile carries every absorbed clue,
// so that the final blast can credit the whole original colour.
/** @typedef {{answer:string,clues:readonly string[]}} Group */
/** @typedef {{id:string,kind:'clue'|'answer',text:string,group:number,need:number,packed?:string[]}} Tile */
/** @typedef {(Tile|null)[]} Board */
/** @typedef {'left'|'right'|'up'|'down'} Direction */
/** @typedef {{a:number,b:number}} Pair */
/** @typedef {'wave'|'tide'|'monsoon'} Power */
/** @typedef {Pair|{direction:Direction}|{power:true}} Action */
/** @typedef {{from:number,to:number}} Motion */
/**
 * @typedef {object} Match
 * @property {Board} cells
 * @property {number} seed
 * @property {number} level
 * @property {number} remaining
 * @property {number} score
 * @property {number} streak
 * @property {number} lives
 * @property {number} moves
 * @property {number} movesLeft
 * @property {number[]} best
 * @property {number} stars
 * @property {Power|null} power
 * @property {'playing'|'won'|'lost'} status
 */
/**
 * @typedef {object} Step
 * @property {'merge'|'pair'|'blast'|'miss'|'fall'|'slide'|'power'|'invalid'} type
 * @property {Board} cells
 * @property {number[]} indices
 * @property {Motion[]} [moves]
 * @property {number} [size]
 * @property {number} [points]
 * @property {Power} [power]
 * @property {number} [combo]
 * @property {string} [message]
 */
/** @typedef {{state:Match,events:Step[]}} Turn */

const axis = [0, 1, 2, 3, 4];
const rows = axis.map(r => axis.map(c => r * 5 + c));
const columns = axis.map(c => axis.map(r => r * 5 + c));
const paths = {
  left: rows, right: rows.map(row => [...row].reverse()),
  up: columns, down: columns.map(col => [...col].reverse()),
};

// The first pair and the largest group each have one tile a step away.
// The actor at 12 and the surrounding films remain in place after 2 → 1.
const opening = [[2, 0], [12, 3, 7, 11, 13, 17]];
export const moveLimit = 20;
const reliefLimit = 5;
const strength = { wave: 1, tide: 2, monsoon: 3 };
/** @type {Map<number,Power>} */
const rewards = new Map([[4, 'wave'], [5, 'tide'], [6, 'monsoon']]);

/** @param {readonly Group[]} groups @param {number} seed @param {number} [level] @returns {Match} */
export function createMatch(groups, seed, level = 1) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff || !Number.isSafeInteger(level) || level < 1) {
    throw new RangeError('Expected an unsigned seed and a positive level');
  }
  if (!Array.isArray(groups) || !groups.length || groups.length > 12) throw new TypeError('Expected groups of cards');
  /** @type {Board} */
  const cells = Array(25).fill(null);
  /** @type {Tile[]} */
  const waiting = [];
  const labels = new Set();
  const tutorial = level === 1 && groups[0]?.clues?.length === 1;
  for (const [group, family] of groups.entries()) {
    if (!Array.isArray(family?.clues) || family.clues.length < 1 || family.clues.length > 5) {
      throw new TypeError('Each answer needs one to five clues');
    }
    for (const [index, text] of [family.answer, ...family.clues].entries()) {
      if (typeof text !== 'string' || !text.trim()) throw new TypeError('Blank card');
      const key = text.normalize().trim().toLowerCase();
      if (labels.has(key)) throw new TypeError('Duplicate card');
      labels.add(key);
      /** @type {Tile} */
      const tile = { id: group + '-' + index, kind: index ? 'clue' : 'answer', text, group,
        need: family.clues.length };
      const seat = tutorial ? opening[group]?.[index] : undefined;
      if (seat === undefined) waiting.push(tile);
      else cells[seat] = tile;
    }
  }
  if (labels.size !== 25) throw new RangeError('A board needs exactly 25 cards');

  // Deal larger families first into seeded, shuffled seats. Keep all
  // non-tutorial colours apart so every visible contact can react.
  const seats = cells.flatMap((tile, i) => tile ? [] : [i]);
  let x = seed;
  /** @template T @param {T[]} items */
  function shuffle(items) {
    for (let i = items.length - 1; i > 0; i--) {
      x = (x + 0x6d2b79f5) >>> 0;
      let t = Math.imul(x ^ (x >>> 15), x | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      const j = Math.floor(((t ^ (t >>> 14)) >>> 0) / 0x100000000 * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
  }
  for (let attempt = 0; ; attempt++) {
    for (const seat of seats) cells[seat] = null;
    if (attempt === 64) {
      // Bounded fallback, dealing each family on alternating squares.
      waiting.sort((a, b) => b.need - a.need || a.group - b.group);
      seats.sort((a, b) => b % 2 - a % 2 || a - b);
      seats.forEach((seat, i) => { cells[seat] = waiting[i]; });
    } else {
      shuffle(waiting);
      shuffle(seats);
      waiting.sort((a, b) => b.need - a.need);
      for (const tile of waiting) {
        const seat = seats.find(i => !cells[i] && neighbors[i].every(j => cells[j]?.group !== tile.group));
        if (seat === undefined) break;
        cells[seat] = tile;
      }
      if (cells.includes(null)) continue;
    }
    const best = Array(groups.length).fill(0);
    for (const { group, indices } of clusters(cells)) best[group] = Math.max(best[group], indices.length);
    if (groups.every(({ clues }, group) => best[group] <= clues.length)) {
      /** @type {Match} */
      const state = { seed, level, cells, remaining: 25, lives: 5, score: 0, streak: 0, moves: 0, stars: 0,
        movesLeft: moveLimit, best, power: null, status: 'playing' };
      // Keep both tutorial moves legible. An accidental cascade here could
      // remove the families intended to demonstrate the first power.
      if (!tutorial || groups[1].clues.length < 3) return state;
      const pair = playMatch(state, { a: 2, b: 1 }).state;
      const blast = playMatch(pair, { a: 3, b: 8 }).state;
      if (blast.remaining === 22 - groups[1].clues.length || attempt === 64) return state;
    }
    if (attempt === 64) throw new Error('Unable to place a disconnected family');
  }
}

/** @param {number} i */
const position = i => Number.isInteger(i) && i >= 0 && i < 25;

/** @param {number} i */
const row = i => Math.floor(i / 5);
/** @param {number} a @param {number} b */
const distance = (a, b) => Math.abs(row(a) - row(b)) + Math.abs(a % 5 - b % 5);
const neighbors = Array.from({ length: 25 }, (_, i) =>
  [i + 5, i - 5, i + 1, i - 1].filter(j => position(j) && distance(i, j) === 1));

/** Flood fill in reading order. Neither diagonals nor row edges wrap.
 * @param {Board} cells */
function clusters(cells) {
  const seen = new Uint8Array(25);
  const parts = [];
  for (let i = 0; i < 25; i++) {
    const tile = cells[i];
    if (!tile || seen[i]) continue;
    const { group, need } = tile;
    const indices = [i];
    seen[i] = 1;
    for (const member of indices) {
      for (const j of neighbors[member]) {
        if (seen[j] || cells[j]?.group !== group) continue;
        seen[j] = 1;
        indices.push(j);
      }
    }
    parts.push({ group, need, indices });
  }
  return parts;
}

/** Choose a colour with the fewest tiles outside its biggest cluster, then
 * its nearest outsider. Each swap either grows that cluster or reduces
 * the gap by one. Recomputing the minimum after each swap cannot loop.
 * A selection restricts the search to that colour.
 * @param {Match} state @param {number} [selected] @returns {Pair|null} */
export function hintMatch(state, selected = -1) {
  if (state.status !== 'playing') return null;
  const { cells } = state;
  const focus = cells[selected]?.group;
  let fewest = Infinity, closest = Infinity, first = Infinity;
  let hint = null;
  const counts = Array(state.best.length).fill(0);
  for (const tile of cells) if (tile) counts[tile.group]++;
  for (const { indices, group } of clusters(cells)) {
    if (focus !== undefined && focus !== group) continue;
    const outside = counts[group] - indices.length;
    if (!outside || outside > fewest) continue;
    for (let a = 0; a < 25; a++) {
      if (cells[a]?.group !== group || indices.includes(a)) continue;
      for (const target of indices) {
        const gap = distance(a, target);
        if (outside === fewest && (gap > closest || (gap === closest && group >= first))) continue;
        // Closest-outsider paths cannot pass through another tile of this colour.
        const b = neighbors[a].find(j => distance(j, target) === gap - 1 && cells[j]?.group !== group);
        if (b === undefined) continue;
        fewest = outside;
        closest = gap;
        first = group;
        hint = { a, b };
      }
    }
  }
  return hint;
}

/** @param {Match} state @param {string} message @param {number[]} [indices] @returns {Turn} */
function invalid(state, message, indices = []) {
  return { state, events: [{ type: 'invalid', cells: state.cells, indices: indices.filter(position), message }] };
}

/** @param {Turn} turn @param {Omit<Step,'cells'>} step */
function emit(turn, step) {
  turn.events.push({ ...step, cells: [...turn.state.cells] });
}

/** @param {Match} s @param {number[]} indices */
function remove(s, indices) {
  for (const i of indices) s.cells[i] = null;
  s.remaining -= indices.length;
}

/** @param {Turn} turn @param {Motion[]} moves @param {'slide'|'fall'} type */
function move(turn, moves, type) {
  if (!moves.length) return;
  const before = [...turn.state.cells];
  for (const { from } of moves) turn.state.cells[from] = null;
  for (const { from, to } of moves) turn.state.cells[to] = before[from];
  emit(turn, { type, moves, indices: moves.map(m => m.to) });
}

/** @param {Turn} turn @param {Board} after @param {'slide'|'fall'} type */
function rearrange(turn, after, type) {
  const moves = [];
  for (const [to, tile] of after.entries()) {
    if (!tile || turn.state.cells[to] === tile) continue;
    moves.push({ from: turn.state.cells.indexOf(tile), to });
  }
  move(turn, moves, type);
}

/** @param {Turn} turn @param {Direction} direction @param {'slide'|'fall'} type @param {boolean} [afterMiss] */
function compress(turn, direction, type, afterMiss = false) {
  /** @type {Board} */
  const after = Array(25).fill(null);
  for (const lane of paths[direction]) {
    let dest = 0;
    for (const from of lane) {
      const tile = turn.state.cells[from];
      if (tile) after[lane[dest++]] = tile;
    }
  }
  if (afterMiss) separate(after, turn.state.cells);
  rearrange(turn, after, type);
}

/** Track the identities of both neighbours, since a board slide can
 * carry an existing edge intact or put two new neighbours in its place.
 * @param {Board} before @param {Board} cells @param {number} i */
function newContact(before, cells, i) {
  const tile = cells[i];
  if (!tile) return false;
  return neighbors[i].some(j => {
    const other = cells[j];
    return other?.group === tile.group && distance(before.indexOf(tile), before.indexOf(other)) !== 1;
  });
}

/** Relief costs at most five slots. Redirect any new contact during this
 * special fall to a nearby empty square, keeping unaffected edges intact.
 * @param {Board} cells @param {Board} before */
function separate(cells, before) {
  // A shortened family can become complete even if its old edge never
  // moved. Leave one member apart so the player can still earn the clear.
  const complete = new Set(clusters(cells)
    .filter(({ indices, need }) => indices.reduce((n, i) => n + weight(cells[i]), 0) === need + 1)
    .map(({ indices }) => indices[0]));
  for (const [i, tile] of cells.entries()) {
    if (!tile || (!complete.has(i) && !newContact(before, cells, i))) continue;
    let to = -1, gap = Infinity;
    for (let j = 0; j < 25; j++) {
      if (cells[j] || distance(i, j) >= gap) continue;
      if (neighbors[j].some(k => k !== i && cells[k]?.group === tile.group)) continue;
      to = j;
      gap = distance(i, j);
    }
    if (to < 0) {
      const tiles = cells.filter(t => t !== null).sort((a, b) => a.group - b.group);
      const seats = [...cells.keys()].reverse().sort((a, b) => a % 2 - b % 2);
      cells.fill(null);
      tiles.forEach((t, n) => { cells[seats[n]] = t; });
      return;
    }
    cells[to] = tile;
    cells[i] = null;
  }
}

/** @param {Tile|null} tile */
const weight = tile => tile ? 1 + (tile.packed?.length ?? 0) : 0;

/** One contact consumes its entire connected component. A partial burst
 * keeps the answer if present, otherwise a movable clue. Only newly
 * absorbed physical tiles pay merge points. Their labels travel together.
 * @param {Turn} turn @param {number[]} indices @param {boolean} earnPower @param {number} destination */
function burst(turn, indices, earnPower, destination) {
  const s = turn.state;
  const root = indices.find(i => s.cells[i]?.kind === 'answer') ??
    (indices.includes(destination) ? destination : indices[0]);
  const survivor = s.cells[root];
  if (!survivor) return;
  const absorbed = indices.filter(i => i !== root);
  const ordered = [root, ...absorbed];
  const size = ordered.reduce((n, i) => n + weight(s.cells[i]), 0);
  s.best[survivor.group] = Math.max(s.best[survivor.group], size);
  if (size < survivor.need + 1) {
    const packed = [...(survivor.packed ?? [])];
    for (const i of absorbed) {
      const clue = s.cells[i];
      if (clue) packed.push(clue.text, ...(clue.packed ?? []));
    }
    s.cells[root] = { ...survivor, packed };
    remove(s, absorbed);
    const points = 10 * absorbed.length;
    s.score += points;
    emit(turn, { type: 'merge', indices: ordered, size, points });
    return;
  }

  remove(s, ordered);
  const points = (size - 1) * (10 * Math.min(++s.streak, 5) + (size > 2 ? 30 : 0));
  s.score += points;
  const reward = earnPower && rewards.get(size);
  if (reward && (!s.power || strength[reward] > strength[s.power])) {
    s.power = reward;
    emit(turn, { type: 'blast', indices: ordered, size, points, power: reward });
  } else {
    emit(turn, { type: size === 2 ? 'pair' : 'blast', indices: ordered, size, points });
  }
}

/** Resolve new edges simultaneously before each fall. A deliberate swap
 * of like colours also triggers an existing edge, including the tutorial.
 * @param {Turn} turn @param {Board} before @param {boolean} earnPower @param {number} [destination] */
function settle(turn, before, earnPower, destination = -1) {
  const s = turn.state;
  while (s.remaining) {
    const matches = clusters(s.cells).filter(({ indices }) => indices.length > 1 &&
      (indices.includes(destination) || indices.some(i => newContact(before, s.cells, i))));
    if (!matches.length) return;
    for (const { indices } of matches) burst(turn, indices, earnPower, destination);
    destination = -1;
    before = [...s.cells];
    compress(turn, 'down', 'fall');
  }
}

/** Pull the smallest family into a connected patch around its answer.
 * Grow through same-colour neighbours first. For each remaining space,
 * draw the nearest outsider in, moving any displaced tile back to its seat.
 * @param {Turn} turn @param {Power} power */
function cascade(turn, power) {
  const s = turn.state;
  s.power = null;
  for (let combo = 1; combo <= strength[power] && s.remaining; combo++) {
    const { cells } = s;
    let anchor = -1, size = Infinity;
    for (const [i, tile] of cells.entries()) {
      if (tile?.kind === 'answer' && tile.need < size) {
        anchor = i;
        size = tile.need;
      }
    }
    const answer = cells[anchor];
    if (!answer) return;
    const outside = cells.flatMap((t, i) => i !== anchor && t?.group === answer.group ? [i] : []);
    const points = 50 * combo;
    s.score += points;
    emit(turn, { type: 'power', indices: [anchor, ...outside], power, combo, points });
    const patch = [anchor];
    const after = [...cells];
    while (outside.length) {
      let from = -1, to = -1, gap = Infinity;
      for (const edge of patch) {
        for (const dest of neighbors[edge]) {
          if (patch.includes(dest)) continue;
          for (const origin of outside) {
            const d = distance(origin, dest);
            if (d >= gap) continue;
            from = origin;
            to = dest;
            gap = d;
          }
        }
      }
      patch.push(to);
      outside.splice(outside.indexOf(from), 1);
      [after[from], after[to]] = [after[to], after[from]];
    }
    // A displaced tile may move again as the patch grows. Animate only
    // the final permutation so each real tile has exactly one destination.
    const before = [...cells];
    rearrange(turn, after, 'slide');
    settle(turn, before, false);
  }
}

/** A full board has no gaps. Rotate each lane one step toward the
 * requested edge instead. Wrap affects movement only, never adjacency.
 * @param {Turn} turn @param {Direction} direction */
function swipe(turn, direction) {
  if (turn.state.remaining < 25) return compress(turn, direction, 'slide');
  const moves = paths[direction].flatMap(lane =>
    lane.map((from, i) => ({ from, to: lane[(i + 4) % 5] })));
  move(turn, moves, 'slide');
}

/** Clear a whole colour or a proper subset of its clues. The last mask
 * would leave an answer by itself, so skip it.
 * @param {Board} cells @param {number[]} family */
function choices(cells, family) {
  const clues = family.filter(i => cells[i]?.kind === 'clue');
  const options = [family];
  for (let mask = 0; mask < (1 << clues.length) - 1; mask++) {
    options.push(clues.filter((_, k) => mask & (1 << k)));
  }
  return options;
}

/** @typedef {{indices:number[],rank:number[]}} Plan */
/** Compare two plans that clear the same number of tiles.
 * @param {Plan} candidate @param {Plan|undefined} best */
function better(candidate, best) {
  if (!best) return true;
  for (const [i, x] of candidate.rank.entries()) {
    if (x !== best.rank[i]) return x > best.rank[i];
  }
  return false;
}

/** Keep the best plan for every reachable count up to five. Avoid taking
 * singletons and splitting groups. Prefer the colours just moved and
 * neighbouring tiles when multiple removals are equally complete.
 * @param {Board} cells @param {number} a @param {number} b */
function relief(cells, a, b) {
  /** @type {Map<number,number[]>} */
  const groups = new Map();
  for (const i of new Set([a, b, ...cells.keys()])) {
    const tile = cells[i];
    if (!tile) continue;
    if (!groups.has(tile.group)) groups.set(tile.group, []);
    groups.get(tile.group)?.push(i);
  }
  /** @type {Plan[]} */
  let plans = [{ indices: [], rank: [0, 0, 0, 0, 0] }];
  for (const family of groups.values()) {
    const touched = family.includes(a) || family.includes(b);
    /** @type {Plan[]} */
    const next = [];
    for (const subset of choices(cells, family)) {
      const partial = subset.length > 0 && subset.length < family.length;
      const edges = subset.reduce((n, i) =>
        n + neighbors[i].filter(j => j > i && subset.includes(j)).length, 0);
      const delta = [-Number(subset.length === 1), -Number(partial), touched ? subset.length : 0,
        Number(subset.includes(a)) + Number(a !== b && subset.includes(b)), edges];
      plans.forEach(plan => {
        const n = plan.indices.length + subset.length;
        if (n > reliefLimit) return;
        const candidate = { indices: plan.indices.concat(subset), rank: plan.rank.map((x, k) => x + delta[k]) };
        if (better(candidate, next[n])) next[n] = candidate;
      });
    }
    plans = next;
  }
  // An all-pair board, for example, can safely shed only an even number.
  const best = plans[plans.length - 1];
  return [...new Set([a, b, ...best.indices])].filter(i => best.indices.includes(i));
}

/** @param {Turn} turn @param {number} a @param {number} b */
function miss(turn, a, b) {
  const s = turn.state;
  s.lives--;
  s.streak = 0;
  if (!s.lives) {
    s.status = 'lost';
    emit(turn, { type: 'miss', indices: [], points: 0, message: 'No lives left.' });
    return;
  }
  const indices = relief(s.cells, a, b);
  remove(s, indices);
  for (const [i, tile] of s.cells.entries()) {
    if (!tile) continue;
    const need = s.cells.reduce((n, t) => t?.group === tile.group ? n + weight(t) : n, 0) - 1;
    if (need !== tile.need) {
      s.cells[i] = { ...tile, need };
      s.best[tile.group] = 0;
    }
  }
  emit(turn, { type: 'miss', indices, points: 0, message: indices.length + ' tiles cleared for no points.' });
  compress(turn, 'down', 'fall', true);
}

/** @param {Match} state @param {Action} action @returns {Turn} */
export function playMatch(state, action) {
  if (state.status !== 'playing') return { state, events: [] };
  if (!action || typeof action !== 'object') return invalid(state, 'Swap neighbours or slide the board.');
  const s = { ...state, cells: [...state.cells], best: [...state.best], moves: state.moves + 1 };
  /** @type {Turn} */
  const turn = { state: s, events: [] };
  if ('power' in action) {
    if (action.power !== true || Object.keys(action).length !== 1 || !s.power) {
      return invalid(state, 'Clear a group of four or more tiles to earn a power.');
    }
    cascade(turn, s.power);
    if (!turn.events.length) return invalid(state, 'No group is available.');
  } else {
    if ('direction' in action) {
      if (typeof action.direction !== 'string' || !Object.hasOwn(paths, action.direction)) {
        return invalid(state, 'Swipe along a row or column.');
      }
      swipe(turn, action.direction);
      if (!turn.events.length) return invalid(state, 'Try a different direction.');
    } else {
      const { a, b } = action;
      if (!position(a) || !position(b) || !s.cells[a] || distance(a, b) !== 1) {
        return invalid(state, 'Move one space up, down, left or right.', [a, b]);
      }
      const moves = [{ from: a, to: b }];
      if (s.cells[b]) moves.push({ from: b, to: a });
      move(turn, moves, 'slide');
    }
    settle(turn, state.cells, true, 'direction' in action ? -1 : action.b);
  }
  if (s.remaining < state.remaining) {
    s.movesLeft = moveLimit;
  } else if (--s.movesLeft === 0) {
    const [a, b = a] = turn.events[0].indices;
    miss(turn, a, b);
    if (s.lives) s.movesLeft = moveLimit;
  }
  if (!s.remaining) {
    s.status = 'won';
    s.stars = s.lives === 5 ? 3 : s.lives >= 3 ? 2 : 1;
    if (s.lives === state.lives) {
      const end = turn.events[turn.events.length - 1];
      end.points = (end.points ?? 0) + s.lives * 100;
      s.score += s.lives * 100;
    }
  }
  return turn;
}
