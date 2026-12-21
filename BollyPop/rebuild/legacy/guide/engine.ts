import type { Cell, GameEvent, Level, State, Tile } from './types.js';
import { rng, shuffle } from './rng.js';

const NO_LIMIT = 1_000_000_000;

// An answer with 3 or more clues turns into a star after 2 links.
// The star then blasts the clues that are left. Fewer clues: link them all.
const need = (clues: number): number => (clues >= 3 ? 2 : clues);

// Turn a level's pairs into tiles.
// A key with no children is a clue. A key with children is an answer.
// An answer that also has a parent is a "middle" tile (a movie between a song and a star).
export function buildTiles(level: Level): Tile[] {
  const parent = new Map<string, string>();
  const kids = new Map<string, number>();
  const order: string[] = [];
  const see = (k: string): void => {
    if (!kids.has(k)) {
      kids.set(k, 0);
      order.push(k);
    }
  };
  for (const [child, par] of level.pairs) {
    see(child);
    see(par);
    parent.set(child, par);
    kids.set(par, (kids.get(par) ?? 0) + 1);
  }
  const rootOf = (k: string): string => {
    let r = k;
    for (let p = parent.get(r); p !== undefined; p = parent.get(r)) r = p;
    return r;
  };
  return order.map((key, id): Tile => {
    const cut = key.indexOf(':');
    const base = { id, key, tag: key.slice(0, cut), text: key.slice(cut + 1) };
    const owner = parent.get(key) ?? null;
    const n = kids.get(key) ?? 0;
    if (n === 0) return { kind: 'clue', ...base, owner: owner ?? key, root: rootOf(key), rank: 1 };
    return { kind: 'answer', ...base, owner, root: rootOf(key), charge: 0, need: owner === null ? need(n) : n };
  });
}

export function newGame(level: Level): State {
  const tiles = shuffle(buildTiles(level), rng(level.id));
  const size = level.cols * level.rows;
  const cells: Cell[] = Array.from({ length: size }, (_, i) => tiles[i] ?? null);
  const s: State = {
    cols: level.cols,
    rows: level.rows,
    cells,
    deck: tiles.slice(size),
    movesLeft: level.moves === 0 ? NO_LIMIT : level.moves,
    strikesLeft: level.strikes,
    score: 0,
    streak: 0,
    status: 'play',
  };
  finish(s, []);
  return s;
}

// The player joined two tiles. Order does not matter.
export function link(s: State, i: number, j: number): GameEvent[] {
  const x = s.cells[i];
  const y = s.cells[j];
  if (s.status !== 'play' || !x || !y || i === j || x.kind === 'star' || y.kind === 'star') return [];
  const [ci, ai] = x.kind === 'clue' ? [i, j] : [j, i];
  const clue = s.cells[ci];
  const ans = s.cells[ai];
  s.movesLeft--;
  if (clue?.kind !== 'clue' || ans?.kind !== 'answer' || clue.owner !== ans.key) {
    s.strikesLeft--;
    s.streak = 0;
    const ev: GameEvent[] = [{ type: 'strike', a: i, b: j, left: s.strikesLeft }];
    if (s.strikesLeft > 0) relief(s, [i, j], ev);
    return finish(s, ev);
  }
  s.streak++;
  s.score += 10 * clue.rank * Math.min(s.streak, 5);
  const ev: GameEvent[] = [];
  join(s, ci, ai, ev);
  if (ev.some((e) => e.type === 'star')) s.score += 50;
  return finish(s, ev);
}

// Puts a clue into its answer. No checks and no falling: the callers do those.
function join(s: State, ci: number, ai: number, ev: GameEvent[]): void {
  const clue = s.cells[ci];
  const ans = s.cells[ai];
  if (clue?.kind !== 'clue' || ans?.kind !== 'answer') return;
  s.cells[ci] = null;
  ans.charge++;
  ev.push({ type: 'link', from: ci, to: ai, charge: ans.charge, need: ans.need });
  if (ans.charge < ans.need) return;
  if (ans.owner !== null) {
    // A middle tile (a movie) is complete: it becomes a clue for its star.
    s.cells[ai] = { kind: 'clue', id: ans.id, key: ans.key, tag: ans.tag, text: ans.text, owner: ans.owner, root: ans.root, rank: 2 };
    ev.push({ type: 'promote', at: ai });
  } else if (ownsMore(s, ans.key, ai)) {
    s.cells[ai] = { kind: 'star', id: ans.id, key: ans.key, tag: ans.tag, text: ans.text };
    ev.push({ type: 'star', at: ai });
  } else {
    s.cells[ai] = null;
    ev.push({ type: 'pop', at: ai });
  }
}

// A life was lost. To make the board easier the game clears up to 8 cards for free,
// starting with the cards the player just touched and the cards that go with them.
const RELIEF = 8;
function relief(s: State, touched: number[], ev: GameEvent[]): void {
  const hot = new Set<string>();
  for (const t of touched) {
    const c = s.cells[t];
    if (c?.kind === 'clue') hot.add(c.owner);
    if (c?.kind === 'answer') hot.add(c.key);
  }
  const count = (): number => s.cells.filter((c) => c !== null).length;
  const start = count();
  const at = ev.length;
  while (start - count() < RELIEF) {
    const pair = findPair(s, hot) ?? findPair(s);
    if (!pair) break;
    join(s, pair[0], pair[1], ev);
  }
  ev.splice(at, 0, { type: 'relief', cleared: start - count() });
}

// The player tapped a star tile: everything that belongs to that star goes.
export function blast(s: State, i: number): GameEvent[] {
  const star = s.cells[i];
  if (s.status !== 'play' || star?.kind !== 'star') return [];
  s.movesLeft--;
  const cells: number[] = [];
  s.cells.forEach((c, k) => {
    if (c && c.kind !== 'star' && c.root === star.key) cells.push(k);
  });
  for (const k of cells) s.cells[k] = null;
  const before = s.deck.length;
  s.deck = s.deck.filter((d) => d.kind === 'star' || d.root !== star.key);
  const hidden = before - s.deck.length;
  s.cells[i] = null;
  s.score += 30 * (cells.length + hidden);
  return finish(s, [{ type: 'blast', at: i, cells, hidden }]);
}

// Is there at least one useful move on the board right now?
export function hasMove(s: State): boolean {
  return s.cells.some((c) => c?.kind === 'star') || findPair(s) !== null;
}

// First clue whose answer is also on the board. Used for hints, by the bot and by relief.
// With "only", it looks just at clues that belong to those answers.
export function findPair(s: State, only?: Set<string>): [number, number] | null {
  const where = new Map<string, number>();
  s.cells.forEach((c, k) => {
    if (c?.kind === 'answer') where.set(c.key, k);
  });
  for (let k = 0; k < s.cells.length; k++) {
    const c = s.cells[k];
    if (c?.kind !== 'clue' || (only && !only.has(c.owner))) continue;
    const at = where.get(c.owner);
    if (at !== undefined) return [k, at];
  }
  return null;
}

function ownsMore(s: State, key: string, except: number): boolean {
  const mine = (t: Cell): boolean => t !== null && t.kind !== 'star' && t.root === key;
  return s.cells.some((c, k) => k !== except && mine(c)) || s.deck.some(mine);
}

// After every move: let tiles fall, drop new ones in, decide win or lose,
// and make sure the player is never left without a move.
function finish(s: State, ev: GameEvent[]): GameEvent[] {
  settle(s, ev);
  if (!s.cells.some((c) => c !== null)) s.status = 'won';
  else if (s.strikesLeft <= 0 || s.movesLeft <= 0) s.status = 'lost';
  if (s.status === 'play' && !hasMove(s)) rescue(s, ev);
  if (s.status !== 'play') ev.push({ type: 'end', won: s.status === 'won' });
  return ev;
}

function settle(s: State, ev: GameEvent[]): void {
  for (let x = 0; x < s.cols; x++) {
    let write = s.rows - 1;
    for (let y = s.rows - 1; y >= 0; y--) {
      const from = y * s.cols + x;
      const t = s.cells[from];
      if (!t) continue;
      const to = write * s.cols + x;
      if (to !== from) {
        s.cells[to] = t;
        s.cells[from] = null;
        ev.push({ type: 'fall', from, to });
      }
      write--;
    }
    for (let y = write; y >= 0; y--) {
      const t = s.deck.shift();
      if (!t) break;
      s.cells[y * s.cols + x] = t;
      ev.push({ type: 'spawn', at: y * s.cols + x });
    }
  }
}

// No move on the board: bring in the first waiting tile that makes one.
function rescue(s: State, ev: GameEvent[]): void {
  const answers = new Map<string, number>();
  const wanted = new Map<string, number>();
  s.cells.forEach((c, k) => {
    if (c?.kind === 'answer') answers.set(c.key, k);
    if (c?.kind === 'clue') wanted.set(c.owner, k);
  });
  const partner = (d: Tile): number | undefined =>
    d.kind === 'clue' ? answers.get(d.owner) : d.kind === 'answer' ? wanted.get(d.key) : undefined;
  const di = s.deck.findIndex((d) => partner(d) !== undefined);
  const incoming = s.deck[di];
  if (!incoming) return;
  const keep = partner(incoming);
  const at = s.cells.findIndex((c, k) => c !== null && k !== keep);
  const out = s.cells[at];
  if (!out) return;
  s.deck.splice(di, 1);
  s.deck.push(out);
  s.cells[at] = incoming;
  ev.push({ type: 'rescue', at });
}
