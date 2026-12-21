import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { openHttpResultsStore } from '../server/sqlite.mjs';

async function fixture(t) {
  const directory = await mkdtemp(join(tmpdir(), 'mania-group-'));
  const filename = join(directory, 'results.sqlite');
  const store = openHttpResultsStore(filename);
  const witness = new DatabaseSync(filename);
  t.after(async () => {
    store.close();
    witness.close();
    await rm(directory, { recursive: true, force: true });
  });
  return { store, witness };
}
const win = { mode: 'history', number: 1, player: 'test', stars: 3, score: 1200 };
const count = db => db.prepare('SELECT COUNT(*) AS n FROM results').get().n;

test('grouped writes preserve order, commit before acknowledging and drain on shutdown', async t => {
  const { store, witness } = await fixture(t);
  const pending = Array.from({ length: 135 }, (_, index) =>
    store.saveBest({ ...win, player: String(index) }).then(best => {
      assert.ok(count(witness) >= index + 1);
      assert.equal(best.updated, true);
    }));
  const repeated = store.saveBest({ ...win, player: '134', stars: 2, score: 800 });
  store.close();
  await Promise.all(pending);
  assert.deepEqual(await repeated, { score: 1200, stars: 3, updated: false });
  assert.equal(count(witness), 135);
  await assert.rejects(store.saveBest(win), /closing/);
});

test('a failed write rolls back its group and the next request can retry', async t => {
  const { store, witness } = await fixture(t);
  witness.exec(`CREATE TRIGGER fail_write BEFORE INSERT ON results WHEN new.player = 'fail'
    BEGIN SELECT RAISE(ABORT, 'forced failure'); END;`);
  const group = await Promise.allSettled([
    store.saveBest(win), store.saveBest({ ...win, player: 'fail' }), store.saveBest({ ...win, player: 'another' }),
  ]);
  assert.deepEqual(group.map(result => result.status), ['rejected', 'rejected', 'rejected']);
  assert.equal(count(witness), 0);
  assert.equal((await store.saveBest(win)).updated, true);
  assert.equal(count(witness), 1);
});
