import { tagOf, textOf } from './key.ts';
import { rng, shuffle } from './rng.ts';
import type { Cell, Level, State, Tile } from './types.ts';

export function openingBoard(level: Level, seats: readonly Cell[]): Cell[] {
  if (seats.length !== level.cols * level.rows) throw new RangeError('Wrong board size');
  return shuffle(seats, rng(level.id));
}

function topOf(key: string, owners: ReadonlyMap<string, string>) {
  let current = key;
  for (let step = 0; step <= owners.size; step++) {
    const next = owners.get(current);
    if (next === undefined) return current;
    current = next;
  }
  throw new RangeError('Parent cycle at ' + key);
}

type StartingTile = Exclude<Tile, { kind: 'star' }>;

export function buildTiles(level: Level): StartingTile[] {
  const children = new Map<string, number>();
  const owners = new Map<string, string>();
  for (const [child, parent] of level.pairs) {
    if (owners.has(child)) throw new RangeError('Duplicate clue owner for ' + child);
    owners.set(child, parent);
    if (!children.has(child)) children.set(child, 0);
    children.set(parent, (children.get(parent) ?? 0) + 1);
  }
  return Array.from(children, ([key, count], id): StartingTile => {
    const owner = owners.get(key) ?? null;
    const base = { key, root: topOf(key, owners), id, tag: tagOf(key), text: textOf(key) };
    if (count === 0 && owner !== null) return { ...base, kind: 'clue', owner, rank: 1 };
    return {
      ...base,
      kind: 'answer',
      owner,
      charge: 0,
      need: owner === null ? Math.min(2, count) : count,
    };
  });
}

const NO_LIMIT = 1_000_000_000;

export function newGame(level: Level): State {
  const tiles = shuffle(buildTiles(level), rng(level.id));
  const { cols, rows } = level;
  const size = cols * rows;
  const state: State = {
    cols,
    rows,
    cells: Array.from({ length: size }, (_, i) => tiles[i] ?? null),
    deck: tiles.slice(size),
    movesLeft: level.moves === 0 ? NO_LIMIT : level.moves,
    strikesLeft: level.strikes,
    score: 0,
    streak: 0,
    status: 'play',
  };
  if (tiles.length < size) settleOpening(state);
  if (state.strikesLeft <= 0 || state.movesLeft <= 0) state.status = 'lost';
  else if (!hasMove(state)) rescueOpening(state);
  return state;
}

function settleOpening({ cells, cols, rows }: State): void {
  for (let x = 0; x < cols; x++) {
    let write = rows - 1;
    for (let y = rows - 1; y >= 0; y--) {
      const from = y * cols + x;
      const tile = cells[from];
      if (!tile) continue;
      cells[from] = null;
      cells[write * cols + x] = tile;
      write--;
    }
  }
}

export function hasMove(s: State): boolean {
  return s.cells.some((cell) => cell?.kind === 'star') || findPair(s) !== null;
}

export function findPair(
  s: Pick<State, 'cells'>,
  only?: ReadonlySet<string>,
): [number, number] | null {
  const answers = new Map<string, number>();
  s.cells.forEach((cell, i) => {
    if (cell?.kind === 'answer') answers.set(cell.key, i);
  });
  for (const [i, cell] of s.cells.entries()) {
    if (cell?.kind !== 'clue' || (only && !only.has(cell.owner))) continue;
    const answer = answers.get(cell.owner);
    if (answer !== undefined) return [i, answer];
  }
  return null;
}

function rescueOpening({ cells, deck }: State): void {
  const answers = new Map<string, number>();
  const clues = new Map<string, number>();
  cells.forEach((cell, i) => {
    if (cell?.kind === 'answer') answers.set(cell.key, i);
    if (cell?.kind === 'clue') clues.set(cell.owner, i);
  });
  for (const [i, incoming] of deck.entries()) {
    const partner = openingPartner(incoming, answers, clues);
    if (partner === undefined) continue;
    const at = cells.findIndex((cell, index) => cell !== null && index !== partner);
    const outgoing = cells[at];
    if (!outgoing) return;
    cells[at] = incoming;
    deck.splice(i, 1);
    deck.push(outgoing);
    return;
  }
  // A deep chain can hide both endpoints, leaving only upper answers on the board.
  const pair = findPair({ cells: deck });
  if (!pair) return;
  for (const [at, index] of pair.sort((a, b) => b - a).entries()) {
    const incoming = deck[index];
    const out = cells[at];
    if (!incoming || !out) throw new RangeError('Opening requires two cells');
    cells[at] = incoming;
    deck.splice(index, 1);
    deck.push(out);
  }
}

function openingPartner(
  incoming: Tile,
  answers: ReadonlyMap<string, number>,
  clues: ReadonlyMap<string, number>,
): number | undefined {
  if (incoming.kind === 'clue') return answers.get(incoming.owner);
  if (incoming.kind === 'answer') return clues.get(incoming.key);
}
