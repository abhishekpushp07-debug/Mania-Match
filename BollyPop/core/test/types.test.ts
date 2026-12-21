import type { Cell, GameEvent, Level, Mode, State, Tile } from '../src/types.ts';

export const star = { kind: 'star', id: 1, key: 'a:SRK', tag: 'a', text: 'SRK' } satisfies Tile;
const ownedStar = { ...star, owner: 'a:SRK' };
// @ts-expect-error A star cannot inherit an owner, even through a variable.
export const invalidStar: Tile = ownedStar;

export const opening: State['cells'] = [star, null];
export const gap: Cell = null;
// @ts-expect-error An empty square is null and cannot be an undefined array hole.
export const hole: Cell = undefined;

const settings = {
  id: 14,
  mode: 'B',
  rel: 'film to actor',
  cols: 5,
  rows: 5,
  moves: 20,
  strikes: 5,
} as const;
export const level: Level = { ...settings, pairs: [['m:Darr', 'a:SRK']] };
// @ts-expect-error A level must supply its clue and answer pairs.
export const noPairs: Level = settings;

export const playing: State = {
  cols: level.cols,
  rows: level.rows,
  cells: [...opening, ...Array<Cell>(23).fill(null)],
  deck: [star],
  movesLeft: 12,
  strikesLeft: 5,
  score: 100,
  streak: 1,
  status: 'play',
};
export const outcomes: State['status'][] = ['play', 'won', 'lost'];
// @ts-expect-error The engine does not persist a UI pause as a game outcome.
export const paused: State['status'] = 'paused';

export const examples = {
  link: { type: 'link', from: 2, to: 1, charge: 1, need: 2 },
  promote: { type: 'promote', at: 6 },
  pop: { type: 'pop', at: 1 },
  star: { type: 'star', at: 3 },
  blast: { type: 'blast', at: 3, cells: [3, 4], hidden: 0 },
  strike: { type: 'strike', a: 2, b: 1, left: 4 },
  relief: { type: 'relief', cleared: 5 },
  fall: { type: 'fall', from: 3, to: 8 },
  spawn: { type: 'spawn', at: 4 },
  rescue: { type: 'rescue', at: 12 },
  end: { type: 'end', won: true },
} satisfies { [E in GameEvent as E['type']]: E };

export const modes: Mode[] = ['B', 'C', 'P'];
// @ts-expect-error X is not a campaign topic.
export const unknownMode: Mode = 'X';
// @ts-expect-error Level must use the same mode restriction.
export const invalidLevel: Level = { ...level, mode: 'X' };

export function rejectLevelWrites(input: Level) {
  // @ts-expect-error A replay cannot change a level's move budget.
  input.moves = 3;
  // @ts-expect-error Replacing the source of pairs would change the puzzle.
  input.pairs = [['m:Swades', 'a:SRK']];
  // @ts-expect-error A shuffle cannot add pairs to the source data.
  input.pairs[input.pairs.length] = ['m:Darr', 'a:SRK'];
  for (const pair of input.pairs) {
    // @ts-expect-error Neither half of a clue and answer pair can be edited.
    pair[1] = 'a:Aamir Khan';
  }
}

// Input shape regressions
// @ts-expect-error Each tile needs a key.
export const missingKey: Tile = { kind: 'star', id: 3, tag: 'a', text: 'SRK' };
// @ts-expect-error A clue has rank one or two.
export const rank: Extract<Tile, { kind: 'clue' }>['rank'] = 3;
// @ts-expect-error An answer must keep its charge.
export const uncharged: Tile = { ...star, kind: 'answer', owner: null, root: star.key, need: 2 };
// @ts-expect-error A level with zero pairs would start as an instant win.
export const empty: Level = { ...settings, pairs: [] };
// @ts-expect-error A deck stores tiles only, even when the board has gaps.
export const emptyDeckSlot: State['deck'][number] = null;
// @ts-expect-error A result event must include the outcome.
export const noResult: GameEvent = { type: 'end' };
