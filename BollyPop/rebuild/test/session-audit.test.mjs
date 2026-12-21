import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { openResultsStore } from '../server/sqlite.mjs';
import { auditWins } from '../tools/session-audit.mjs';
import { sessionIdentity } from '../tools/session-client.mjs';

async function storedWins(t, wins) {
  const directory = await mkdtemp(join(tmpdir(), 'mania-session-audit-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const path = join(directory, 'results.sqlite');
  const store = openResultsStore(path);
  try {
    for (const win of wins) store.saveBest(win);
  } finally {
    store.close();
  }
  return path;
}

const firstWin = { ...sessionIdentity(0), score: 1200, stars: 3 };
const secondWin = { ...sessionIdentity(1), score: 1200, stars: 3 };

test('audits the exact persisted wins in player order', async (t) => {
  const path = await storedWins(t, [secondWin, firstWin]);
  assert.deepEqual(auditWins(path, 2), { rows: 2, players: 2, levels: 2, score: 2400, stars: 6 });
});

test('rejects missing, additional, and incorrect SQLite results', async (t) => {
  const incomplete = await storedWins(t, [firstWin]);
  assert.throws(() => auditWins(incomplete, 2), /1 of 2 expected wins/);
  assert.throws(() => auditWins(incomplete, 0), /Unexpected SQLite result/);

  for (const changes of [
    { player: sessionIdentity(2).player },
    { mode: 'history' },
    { number: 1000 },
    { score: 800 },
    { stars: 2 },
  ]) {
    const incorrect = await storedWins(t, [firstWin, { ...secondWin, ...changes }]);
    assert.throws(() => auditWins(incorrect, 2), /Incorrect SQLite result for session 1/);
  }
});
