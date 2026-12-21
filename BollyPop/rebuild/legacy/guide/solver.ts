import type { Level } from './types.js';
import { blast, findPair, link, newGame } from './engine.js';

export type Solved = { won: boolean; moves: number; blasts: number; rescues: number; score: number };

// A bot that never makes a mistake. If it cannot finish a level, the level is broken.
// The number of moves it needs is the base for the level's move limit.
export function solve(level: Level): Solved {
  const s = newGame({ ...level, moves: 0 });
  let moves = 0;
  let blasts = 0;
  let rescues = 0;
  while (s.status === 'play' && moves < 10_000) {
    const star = s.cells.findIndex((c) => c?.kind === 'star');
    const pair = star < 0 ? findPair(s) : null;
    if (star < 0 && !pair) break;
    const ev = pair ? link(s, pair[0], pair[1]) : blast(s, star);
    if (!pair) blasts++;
    moves++;
    rescues += ev.filter((e) => e.type === 'rescue').length;
  }
  return { won: s.status === 'won', moves, blasts, rescues, score: s.score };
}
