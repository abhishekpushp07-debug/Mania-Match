// @ts-check
import { minimumFamily } from './match-bank.mjs';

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
 * @property {number} [beat] Successful turns in the BollyPop ruleset.
 * @property {number} [minimum] Minimum family size on staged, pre-gapped boards.
 * @property {number} initial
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

/** Thirteen evenly spaced allowances across the thousand levels.
 * @param {number} level @param {boolean} [festival] */
export function turnLimit(level, festival = false) {
  if (festival && level > 1) {
    const base = level <= 5 ? 18 - 2 * level : level <= 20 ? 8 : level <= 50 ? 7 :
      level <= 200 ? 6 : level <= 500 ? 5 : 4;
    return level % 10 === 0 ? Math.max(4, base - 1) : base;
  }
  return moveLimit - Math.min(12, Math.floor(13 * Math.max(0, level - 1) / 1000));
}

// A successful move advances the rhythm once. Every step in one cascade
// uses the same pull, including any automatic slides paid for by a power.
/** @type {Direction[][]} */
const patterns = [
  ['down'], ['down'], ['down'], ['left'], ['right'], ['up'],
  ['left','right'], ['down','up'], ['right','down','left'], ['down','left','up','right'],
];

/** @param {Match} state @param {number} [ahead] @returns {Direction} */
export function gravity(state, ahead = 0) {
  if (state.beat === undefined) return 'down';
  const chapter = Math.floor((state.level - 1) / 10);
  const step = (state.level - 1) % 10;
  const pattern = patterns[step];
  // Later chapters cycle the opening direction even on the simpler stages.
  const directions = patterns[9];
  const shift = step === 9 ? chapter : chapter % 4;
  return directions[(directions.indexOf(pattern[(state.beat + ahead) % pattern.length]) + shift) % 4];
}

const reliefLimit = 5;
const strength = { wave: 1, tide: 2, monsoon: 3 };
/** @type {Map<number,Power>} */
const rewards = new Map([[4, 'wave'], [5, 'tide'], [6, 'monsoon']]);

/** Limit automatic clears without suppressing natural gravity cascades.
 * Full catalogues retain the original tutorial and archived power rules.
 * @param {Match} state */
export function powerLimit(state) {
  if (!state.minimum) return 3;
  return state.minimum === 3 ? 2 : 1;
}

/** Keep entire families. If the exact opening size is impossible, prefer
 * an extra gap. The first three families anchor the tutorial.
 * @param {readonly Group[]} groups @param {number} level */
function reserve(groups, level) {
  const gaps = Math.max(2, 5 - Math.floor((level - 1) / 250));
  /** @type {Map<number, number[]>} */
  const options = new Map([[0, []]]);
  for (let i = groups.length - 1; i >= (level === 1 ? 3 : 0); i--) {
    for (const [total, ids] of [...options]) {
      const next = total + 1 + groups[i].clues.length;
      if (!options.has(next)) options.set(next, [...ids, i]);
    }
  }
  const available = [...options.keys()].filter(n => n >= gaps).sort((a, b) => a - b);
  return new Set(options.get(available[0]));
}

/** Average distance to the nearest relative, independent of label length.
 * @param {Board} cells */
function spacing(cells) {
  let sum = 0, count = 0;
  for (let i = 0; i < 25; i++) {
    const tile = cells[i];
    if (!tile) continue;
    let nearest = Infinity;
    for (let j = 0; j < 25; j++) {
      if (i !== j && cells[j]?.group === tile.group) nearest = Math.min(nearest, distance(i, j));
    }
    sum += nearest;
    count++;
  }
  return sum / count;
}

/** @param {readonly Group[]} groups @param {number} seed @param {number} [level] @param {boolean} [festival] @returns {Match} */
export function createMatch(groups, seed, level = 1, festival = false) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff || !Number.isSafeInteger(level) || level < 1) {
    throw new RangeError('Expected an unsigned seed and a positive level');
  }
  if (!Array.isArray(groups) || !groups.length || groups.length > 12) throw new TypeError('Expected groups of cards');
  /** @type {Board} */
  const cells = Array(25).fill(null);
  /** @type {Tile[]} */
  const waiting = [];
  const labels = new Set();
  const tutorial = level === 1 && groups[0]?.clues?.length === 1 && groups[1]?.clues?.length >= 3;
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
  // Full 25-label catalogues include the families to reserve. Staged
  // levels supply exactly the labels the player should see on the board.
  const staged = labels.size !== 25;
  const minimum = staged ? minimumFamily(level) : 0;
  if (staged && (minimum < 3 || labels.size < 19 || labels.size > 23)) {
    throw new RangeError('Expected a 25-label catalogue or a staged board with 19 to 23 labels');
  }
  if (staged && groups.some(group => group.clues.length + 1 < minimum)) {
    throw new RangeError('Family too small for this level');
  }

  // Deal larger families first into seeded, shuffled seats. Keep all
  // non-tutorial colours apart so every visible contact can react.
  const omitted = staged ? null : reserve(groups, level);
  const deck = omitted ? waiting.filter(tile => !omitted.has(tile.group)) : waiting;
  const initial = deck.length + cells.filter(Boolean).length;
  const gaps = tutorial ? [1, 8, 6, 4, 9, 14, 19, 24].slice(0, 25 - initial) : [];
  const seats = cells.flatMap((tile, i) => tile || gaps.includes(i) ? [] : [i]);
  let x = seed ^ Math.imul(level - 1, 0x9e3779b1);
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
  // Larger families naturally place relatives closer together. Keep the
  // first staged contacts nearby, then spread the four expert families.
  // Preserve the original target and rounding for archived seeds.
  const progress = Math.min(level - 1, 999);
  const target = !staged ? 2.3 + 1.4 * progress / 999 :
    minimum < 5 ? 2.1 : 2.2 + 0.2 * progress / 999;
  /** @type {Match | undefined} */
  let chosen;
  let deviation = Infinity, candidates = 0;
  for (let attempt = 0; attempt <= 64; attempt++) {
    for (const seat of seats) cells[seat] = null;
    if (attempt === 64) {
      if (chosen) break;
      deck.sort((a, b) => b.need - a.need || a.group - b.group);
      seats.sort((a, b) => b % 2 - a % 2 || a - b);
      deck.forEach((tile, i) => { cells[seats[i]] = tile; });
    } else {
      shuffle(deck);
      shuffle(seats);
      deck.sort((a, b) => b.need - a.need);
      let placed = 0;
      for (const tile of deck) {
        const seat = seats.find(i => !cells[i] && neighbors[i].every(j => cells[j]?.group !== tile.group));
        if (seat === undefined) break;
        cells[seat] = tile;
        placed++;
      }
      if (placed < deck.length) continue;
    }
    const best = Array(groups.length).fill(0);
    for (const { group, indices } of clusters(cells)) best[group] = Math.max(best[group], indices.length);
    if (groups.some(({ clues }, group) => best[group] > clues.length)) continue;
    /** @type {Match} */
    const state = { seed, level, cells: [...cells], initial, remaining: initial,
      lives: 5, score: 0, streak: 0, moves: 0, stars: 0,
      movesLeft: turnLimit(level, festival), best, power: null, status: 'playing' };
    if (festival) state.beat = 0;
    if (staged) state.minimum = minimum;
    if (tutorial) {
      // The first power needs room for a visible demonstration.
      const pair = playMatch(state, { a: 2, b: 1 }).state;
      const blast = playMatch(pair, { a: 3, b: 8 }).state;
      if (blast.remaining === initial - 3 - groups[1].clues.length) return state;
      chosen = state;
      continue;
    }
    const error = Math.abs(spacing(cells) - target);
    if (error < deviation) {
      chosen = state;
      deviation = error;
    }
    if (++candidates === 6 || error < 0.025) break;
  }
  if (!chosen) throw new Error('Unable to deal a playable board');
  return chosen;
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

/** @param {Board} cells @param {number} from @param {number} to */
function contact(cells, from, to) {
  const group = cells[from]?.group;
  return neighbors[to].some(j => j !== from && cells[j]?.group === group);
}

/** Last legal stop in a straight drag. The first new contact or blocker
 * ends the path. A preview can clip there, but replay requires that exact
 * destination and never silently substitutes another square.
 * @param {Match} state @param {number} a @param {number} b */
export function slideTarget(state, a, b) {
  if (state.status !== 'playing' || !position(a) || !position(b) || a === b || !state.cells[a]) return -1;
  if (row(a) !== row(b) && a % 5 !== b % 5) return -1;
  const delta = Math.sign(b - a) * (row(a) === row(b) ? 1 : 5);
  let stop = -1;
  for (let i = a + delta; !state.cells[i]; i += delta) {
    stop = i;
    if (i === b || contact(state.cells, a, i)) break;
  }
  return stop;
}

/** Predict only the immediate contact. The origin must be vacant before
 * flood fill, otherwise it can bridge two disconnected groups.
 * @param {Match} state @param {number} from @param {number} to */
export function previewSlide(state, from, to) {
  if (!position(to) || slideTarget(state, from, to) !== to) return null;
  if (!contact(state.cells, from, to)) return 'slide';
  const cells = [...state.cells];
  cells[to] = cells[from];
  cells[from] = null;
  const family = clusters(cells).find(part => part.indices.includes(to));
  if (!family) return null;
  const size = family.indices.reduce((n, i) => n + weight(cells[i]), 0);
  return size > family.need ? 'blast' : 'join';
}

const rays = neighbors.map((adjacent, from) => adjacent.map(first => {
  const line = [];
  const delta = first - from;
  for (let i = first; position(i) && (Math.abs(delta) === 5 || row(i) === row(from)); i += delta) line.push(i);
  return line;
}));

/** A search node needs only colours and gaps. Before any new contact,
 * stack contents and identities cannot affect which paths are open.
 * @param {Board} cells */
function layoutKey(cells) {
  return String.fromCharCode(...cells.map(t => t ? t.group + 1 : 0));
}

/** Search for the nearest burst in number of legal tile slides. Moving
 * blockers is allowed. Each hint shortens the route to that burst by one,
 * and a burst always reduces occupancy. Prefer the selected colour and
 * complete pairs among equally short routes.
 * @param {Match} state @param {number} [selected] @returns {Pair|null} */
export function hintMatch(state, selected = -1) {
  if (state.status !== 'playing') return null;
  const focus = state.cells[selected]?.group;
  if (state.level === 1 && state.moves <= 1) {
    for (const [a, b, group] of [[2, 1, 0], [3, 8, 1]]) {
      if ((focus === undefined || focus === group) && state.cells[a]?.group === group &&
          slideTarget(state, a, b) === b && contact(state.cells, a, b)) return { a, b };
    }
  }
  const counts = Array(state.best.length).fill(0);
  for (const tile of state.cells) if (tile) counts[tile.group]++;
  const seen = new Set([layoutKey(state.cells)]);
  /** @type {{cells:Board,first:Pair|null}[]} */
  let frontier = [{ cells: state.cells, first: null }];
  while (frontier.length) {
    let choice = null, priority = -Infinity;
    const setup = [];
    for (const { cells, first } of frontier) {
      for (const [a, tile] of cells.entries()) {
        if (!tile) continue;
        for (const ray of rays[a]) {
          for (const b of ray) {
            if (cells[b]) break;
            if (contact(cells, a, b)) {
              const rank = (tile.group === focus ? 20 : 0) + (a === selected ? 8 : 0) - counts[tile.group];
              if (rank > priority) {
                choice = first ?? { a, b };
                priority = rank;
              }
              break;
            }
            if (!choice) setup.push({ cells, first, a, b });
          }
        }
      }
    }
    if (choice) return choice;
    frontier = [];
    for (const { cells, first, a, b } of setup) {
      const after = [...cells];
      after[b] = after[a];
      after[a] = null;
      const key = layoutKey(after);
      if (seen.has(key)) continue;
      seen.add(key);
      frontier.push({ cells: after, first: first ?? { a, b } });
    }
  }
  return null;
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

/** Lead with the tile closest to the edge. Each destination is empty
 * by the time its motion begins, including on a compacting board swipe.
 * @param {Turn} turn @param {Direction} direction @param {'slide'|'fall'} type @param {Set<number>} [affected] */
function compress(turn, direction, type, affected) {
  const moves = [];
  for (const [index, lane] of paths[direction].entries()) {
    if (affected && !affected.has(index)) continue;
    let dest = 0;
    for (const from of lane) {
      if (!turn.state.cells[from]) continue;
      const to = lane[dest++];
      if (from !== to) moves.push({ from, to });
    }
  }
  move(turn, moves, type);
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

/** Only lanes that just lost tiles settle. This preserves open lanes
 * elsewhere, including the gap below Darr during the first tutorial move.
 * @param {Turn} turn @param {Board} before @param {boolean} earnPower @param {number} [destination] */
function settle(turn, before, earnPower, destination = -1) {
  const s = turn.state;
  while (s.remaining) {
    const matches = clusters(s.cells).filter(({ indices }) => indices.length > 1 &&
      (indices.includes(destination) || indices.some(i => newContact(before, s.cells, i))));
    if (!matches.length) return;
    const direction = gravity(s);
    const vertical = direction === 'up' || direction === 'down';
    const affected = new Set();
    for (const { indices } of matches) {
      burst(turn, indices, earnPower, destination);
      for (const i of indices) if (!s.cells[i]) affected.add(vertical ? i % 5 : row(i));
    }
    destination = -1;
    before = [...s.cells];
    compress(turn, direction, 'fall', affected);
  }
}

/** @param {Turn} turn @param {Pair} action @param {boolean} earnPower */
function slide(turn, { a, b }, earnPower) {
  const before = [...turn.state.cells];
  move(turn, [{ from: a, to: b }], 'slide');
  settle(turn, before, earnPower, b);
}

/** A power pays for ordinary legal slides until a colour clears. Stage
 * the slides to highlight the actual family, even if a blocker or a
 * gravity cascade makes another colour finish first.
 * @param {Turn} turn @param {Power} power */
function cascade(turn, power) {
  const s = turn.state;
  s.power = null;
  const limit = Math.min(strength[power], powerLimit(s));
  for (let combo = 1; combo <= limit && s.remaining; combo++) {
    const cells = [...s.cells];
    /** @type {Turn} */
    const stage = { state: s, events: [] };
    let group = -1;
    while (group < 0) {
      const hint = hintMatch(s);
      if (!hint) return;
      const start = stage.events.length;
      slide(stage, hint, false);
      for (let i = start; i < stage.events.length; i++) {
        const event = stage.events[i];
        if (event.type === 'pair' || event.type === 'blast') {
          group = stage.events[i - 1].cells[event.indices[0]]?.group ?? -1;
          break;
        }
      }
    }
    const indices = cells.flatMap((t, i) => t?.group === group ? [i] : []);
    indices.sort((a, b) => Number(cells[b]?.kind === 'answer') - Number(cells[a]?.kind === 'answer'));
    const points = 50 * combo;
    s.score += points;
    turn.events.push({ type: 'power', indices, cells, power, combo, points }, ...stage.events);
  }
}

/** Clear a whole colour or a proper subset of its clues. The last mask
 * would leave an answer by itself, so skip it.
 * @param {Board} cells @param {number[]} family */
function choices(cells, family) {
  const clues = family.filter(i => cells[i]?.kind === 'clue');
  const options = [family];
  for (let mask = 0; mask < (1 << clues.length) - 1; mask++) {
    const subset = clues.filter((_, k) => mask & (1 << k));
    // A partial removal must leave a separated family. Never rearrange
    // surviving pieces to manufacture gaps after a miss.
    const left = family.filter(i => !subset.includes(i));
    const connected = new Set([left[0]]);
    for (const i of connected) {
      for (const j of neighbors[i]) if (left.includes(j)) connected.add(j);
    }
    if (connected.size < left.length) options.push(subset);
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
 * @param {Match} state @param {number} a @param {number} b */
function relief(state, a, b) {
  const { cells, minimum } = state;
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
    const options = minimum ? [family, []] : choices(cells, family);
    for (const subset of options) {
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
  if (minimum && !best.indices.length) {
    // Every remaining family has six separate tiles. Take one clue from
    // each, leaving its answer and four clues. A stack cannot occur here.
    return [...groups.values()].flatMap(family =>
      family.filter(i => cells[i]?.kind === 'clue').slice(0, 1));
  }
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
  const indices = relief(s, a, b);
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
}

/** @param {Match} state @param {Action} action @returns {Turn} */
export function playMatch(state, action) {
  if (state.status !== 'playing') return { state, events: [] };
  if (!action || typeof action !== 'object') return invalid(state, 'Slide a tile into a gap or slide the board.');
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
      compress(turn, action.direction, 'slide');
      if (!turn.events.length) return invalid(state, 'Try a different direction.');
      settle(turn, state.cells, true);
    } else {
      const { a, b } = action;
      if (!position(b) || slideTarget(state, a, b) !== b) {
        return invalid(state, 'Use a clear row or column and stop at the first match.', [a, b]);
      }
      slide(turn, action, true);
    }
  }
  if (s.remaining < state.remaining) {
    if (s.beat !== undefined) s.beat++;
    s.movesLeft = turnLimit(s.level, s.beat !== undefined);
  } else if (--s.movesLeft === 0) {
    const [a, b = a] = turn.events[0].indices;
    miss(turn, a, b);
    if (s.lives) s.movesLeft = turnLimit(s.level, s.beat !== undefined);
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
