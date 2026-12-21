// Every tile on the board is exactly one of these three shapes.
// "kind" tells the code which shape it is holding (a discriminated union).
// key = "type:text", e.g. "m:Sholay" (movie) or "a:Big B" (star). tag = the type part.
export type Tile =
  | { kind: 'clue'; id: number; key: string; tag: string; text: string; owner: string; root: string; rank: 1 | 2 }
  | { kind: 'answer'; id: number; key: string; tag: string; text: string; owner: string | null; root: string; charge: number; need: number }
  | { kind: 'star'; id: number; key: string; tag: string; text: string };

export type Cell = Tile | null;
export type Mode = 'B' | 'C' | 'P';

// One level, exactly as it is stored in levels.json.
// pairs = [child, parent], e.g. ["g:Mehbooba Mehbooba", "m:Sholay"].
// A parent can itself be a child: ["m:Sholay", "a:Big B"] makes a ladder song -> movie -> star.
export type Level = {
  id: number;
  mode: Mode;
  rel: string;
  cols: number;
  rows: number;
  moves: number; // 0 means "no limit" (used by the solver bot)
  strikes: number;
  pairs: [string, string][];
};

// The engine never draws. It returns a list of events and the screen plays them.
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

export type State = {
  cols: number;
  rows: number;
  cells: Cell[]; // row by row, index = y * cols + x
  deck: Tile[]; // tiles waiting to drop in
  movesLeft: number;
  strikesLeft: number;
  score: number;
  streak: number;
  status: 'play' | 'won' | 'lost';
};
