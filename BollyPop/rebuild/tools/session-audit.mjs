import { DatabaseSync } from 'node:sqlite';
import { sessionIdentity } from './session-client.mjs';

export function auditWins(databasePath, size) {
  if (!Number.isSafeInteger(size) || size < 0) throw new RangeError('Expected a nonnegative session count');
  const db = new DatabaseSync(databasePath, { readOnly: true });
  try {
    // The primary key orders the fixed-width hexadecimal player IDs by session index.
    const results = db.prepare('SELECT player, mode, number, score, stars FROM results ORDER BY player, mode, number');
    const levels = new Set();
    let rows = 0;
    let score = 0;
    let stars = 0;
    for (const row of results.iterate()) {
      if (rows >= size) throw new Error(`Unexpected SQLite result for player ${row.player}`);
      const expected = sessionIdentity(rows);
      if (row.player !== expected.player || row.mode !== expected.mode || row.number !== expected.number
          || row.score !== 1200 || row.stars !== 3) {
        throw new Error(`Incorrect SQLite result for session ${rows}. Expected ${JSON.stringify({
          ...expected, score: 1200, stars: 3,
        })}, found ${JSON.stringify(row)}`);
      }
      rows++;
      score += row.score;
      stars += row.stars;
      levels.add(`${row.mode}#${row.number}`);
    }
    if (rows !== size) throw new Error(`SQLite contains ${rows} of ${size} expected wins`);
    return { rows, players: rows, levels: levels.size, score, stars };
  } finally {
    db.close();
  }
}
