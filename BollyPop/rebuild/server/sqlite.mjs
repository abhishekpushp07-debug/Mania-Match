import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export function openResultsStore(filename) {
  if (filename !== ':memory:') mkdirSync(dirname(filename), { recursive: true });
  const db = new DatabaseSync(filename, { timeout: 5000 });

  db.exec(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS results (
      player TEXT NOT NULL,
      mode TEXT NOT NULL,
      number INTEGER NOT NULL,
      score INTEGER NOT NULL,
      stars INTEGER NOT NULL,
      PRIMARY KEY (player, mode, number)
    ) STRICT, WITHOUT ROWID;
  `);

  const upsert = db.prepare(`
    INSERT INTO results (player, mode, number, score, stars) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT (player, mode, number) DO UPDATE SET
      score = excluded.score,
      stars = excluded.stars
    WHERE excluded.score > results.score
      OR (excluded.score = results.score AND excluded.stars > results.stars)
    RETURNING score, stars
  `);
  const find = db.prepare('SELECT score, stars FROM results WHERE player = ? AND mode = ? AND number = ?');

  return {
    saveBest({ player, mode, number, score, stars }) {
      const saved = upsert.get(player, mode, number, score, stars);
      if (saved) return { ...saved, updated: true };
      return { ...find.get(player, mode, number), updated: false };
    },
    async transaction(callback) {
      db.exec('BEGIN IMMEDIATE');
      try {
        await callback();
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
    close() {
      db.close();
    },
  };
}

// Group HTTP submissions arriving together into one durable WAL commit. Keep
// the direct store synchronous for jobs that already manage a transaction.
export function openHttpResultsStore(filename) {
  const store = openResultsStore(filename);
  const limit = 64;
  let queued = [];
  let timer;
  let closing = false;
  let running = false;

  async function flush() {
    clearTimeout(timer);
    timer = undefined;
    if (running) return;
    running = true;
    while (queued.length) {
      const group = queued.splice(0, limit);
      try {
        let saved;
        await store.transaction(() => {
          saved = group.map(item => store.saveBest(item.result));
        });
        // Only acknowledge after COMMIT. An error rolls back the whole group.
        for (const [index, entry] of group.entries()) entry.resolve(saved[index]);
      } catch (error) {
        for (const entry of group) entry.reject(error);
      }
    }
    running = false;
    if (closing) store.close();
  }

  return {
    saveBest(result) {
      if (closing) return Promise.reject(new Error('Results database is closing'));
      return new Promise((resolve, reject) => {
        queued.push({ result, resolve, reject });
        if (running) return;
        if (queued.length === limit) void flush();
        else timer ??= setTimeout(flush, 1);
      });
    },
    close() {
      if (closing) return;
      closing = true;
      void flush();
    },
  };
}
