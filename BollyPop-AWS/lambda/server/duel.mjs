import { getGroups } from '../public/match-bank.mjs';
import { deals } from '../public/deals.mjs';
import { replayRound } from '../public/round-replay.mjs';
import { LIMIT_MS } from '../public/round-clock.mjs';

export class Problem extends Error {}
export function check(ok, message) { if (!ok) throw new Problem(message); }

// Both databases store transcripts as JSON and run the same authoritative
// clock, prefix check, replay, scoring and end-of-match rules.
export function advanceDuel(room, me, cmd, time) {
  const a = room.a === me, foe = a ? room.b : room.a;
  const end = room.start + LIMIT_MS;
  const movesKey = a ? 'movesA' : 'movesB', pointsKey = a ? 'pointsA' : 'pointsB';
  const finish = (winner, reason) => Object.assign(room, {winner, reason});
  if (!room.reason && time > end) {
    const d = room.pointsA - room.pointsB;
    finish(d === 0 ? '' : d > 0 ? room.a : room.b, 'Time up');
  }
  if (cmd.room === room.id && !room.reason) {
    if (cmd.op === 'leave') finish(foe, 'Forfeit');
    if (cmd.op === 'move') {
      const moves = JSON.parse(room[movesKey]);
      check(time >= room.start, 'Wait for GO.');
      check(Array.isArray(cmd.moves) && cmd.moves.length <= 150, 'Invalid move list.');
      check(JSON.stringify(cmd.moves.slice(0, moves.length)) === room[movesKey], 'Reload to resume the saved moves.');
      if (cmd.moves.length > moves.length) {
        const seed = deals[room.topic][room.level-1][0];
        let state;
        try {
          state = replayRound(getGroups(room.topic, room.level), room.level, {moves:cmd.moves,seed,version:5}).state;
        } catch { throw new Problem('Invalid move. Reload the board.'); }
        room[movesKey] = JSON.stringify(cmd.moves);
        room[pointsKey] = state.score;
        if (state.status === 'won') finish(me, 'Board cleared');
        if (state.status === 'lost') finish(foe, 'Out of lives');
      }
    }
  }
  return {id:room.id, foe, start:room.start, end, topic:room.topic, level:room.level,
    moves:JSON.parse(room[movesKey]), score:room[pointsKey], rival:a ? room.pointsB : room.pointsA,
    reason:room.reason, outcome:!room.reason ? null : !room.winner ? 'Draw' : room.winner === me ? 'You win!' : 'Rival wins'};
}
