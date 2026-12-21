type Label = { id: number; key: string; tag: string; text: string };
export type Tile = Label &
  (
    | { kind: 'clue'; owner: string; root: string; rank: 1 | 2 }
    | { kind: 'answer'; owner: string | null; root: string; charge: number; need: number }
    | { kind: 'star'; owner?: never }
  );

export type Cell = Tile | null;
export type State = {
  cols: number;
  rows: number;
  cells: Cell[];
  deck: Tile[];
  movesLeft: number;
  strikesLeft: number;
  score: number;
  streak: number;
  status: 'play' | 'won' | 'lost';
};

export type Mode = 'B' | 'C' | 'P';
type Pair = readonly [clue: string, answer: string];
export type Level = Readonly<{
  id: number;
  mode: Mode;
  rel: string;
  cols: number;
  rows: number;
  moves: number;
  strikes: number;
  pairs: readonly [Pair, ...Pair[]];
}>;

export type GameEvent =
  | { type: 'link'; from: number; to: number; charge: number; need: number }
  | { type: 'promote'; at: number }
  | { type: 'pop'; at: number }
  | { type: 'star'; at: number }
  | { type: 'blast'; at: number; cells: number[]; hidden: number }
  | { type: 'strike'; a: number; b: number; left: number }
  | { type: 'relief'; cleared: number }
  | { type: 'fall'; from: number; to: number }
  | { type: 'spawn'; at: number }
  | { type: 'rescue'; at: number }
  | { type: 'end'; won: boolean };
