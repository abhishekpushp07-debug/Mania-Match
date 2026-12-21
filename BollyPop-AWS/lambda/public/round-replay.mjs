import { createMatch, playMatch } from './match-engine.mjs';
import { playMatch as stackTurn, createMatch as stackDeal } from "./colour-v2.mjs";
import { playMatch as originalTurn, createMatch as originalDeal } from './colour-v1.mjs';

// Merges reset the turn allowance. A legal gap round can exceed 256 turns.
export const MAX_ROUND_MOVES = 1024;

const slot = n => Number.isInteger(n) && n >= 0 && n < 25;
function decode(move) {
  if (move === 'power') return { power: true };
  if (['up', 'down', 'left', 'right'].includes(move)) return { direction: move };
  if (Array.isArray(move) && move.length === 2 && move.every(slot)) return { a: move[0], b: move[1] };
  throw new RangeError('Invalid move');
}

// A V4 save can continue under the new rules. Replay its original prefix
// exactly once on restore, preserving the score, lives and unlocked facts.
export function replayRound(groups, level, saved, onTurn) {
  const { seed, moves, version, legacyTurns } = saved ?? {};
  if (![1, 2, 3, 4, 5].includes(version) || !Number.isInteger(seed) || seed < 1 || seed > 0xfffffffe ||
      !Array.isArray(moves) || moves.length > MAX_ROUND_MOVES ||
      (legacyTurns !== undefined && (version !== 2 || !Number.isInteger(legacyTurns) ||
        legacyTurns < 1 || legacyTurns > moves.length))) throw new RangeError('Invalid round');
  const prefix = version === 1 ? moves.length : legacyTurns ?? 0;
  // Gap formats never accept a prefix from the swap engine.
  const deal = version >= 3 ? createMatch : prefix ? originalDeal : stackDeal;
  const advance = version >= 3 ? playMatch : stackTurn;
  let state = version === 5 ? createMatch(groups, seed, level, true) : deal(groups, seed, level);
  for (const [i, move] of moves.entries()) {
    if (state.status !== 'playing') throw new RangeError('Game already finished');
    const turn = (i < prefix ? originalTurn : advance)(state, decode(move));
    if (turn.state.moves !== state.moves + 1) throw new RangeError('Action did not advance play');
    onTurn?.(state.cells, turn.events);
    state = turn.state;
  }
  return { state, seed, moves, legacyTurns: prefix || undefined };
}
