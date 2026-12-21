import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, rmSync, writeFileSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { audit, readDirectory } from './check-data.ts';

const bank = readDirectory('data');

void test('Every reconstructed match and every guide level passes the file checker', () => {
  assert.deepEqual(bank.problems, []);
  assert.equal(bank.matches.length, 23084);
  assert.equal(bank.levels.length, 3000);
});

void test('Bad rows are all reported with their own IDs and missing references', () => {
  const match = bank.matches[0],
    board = bank.levels[0];
  assert.ok(match && board);
  const bad = audit(
    [
      { ...match, id: 'B-40001', p: 'a: ' },
      { ...match, id: 'B-40002', rel: 'C1' },
      { ...match, id: 'B-40003', c: 'z:Darr' },
      null,
      match,
    ],
    [{ ...board, id: 12, rows: 4 }, { ...board, id: 19, strikes: 2 }, board],
  );
  const report = bad.problems.join('\n');
  for (const id of [
    'B-40001',
    'B-40002',
    'B-40003',
    'row 4',
    'level 12',
    'level 19',
    board.ids[1],
  ]) {
    assert.ok(id && report.includes(id), 'Expected bad input ' + String(id));
  }
});

void test('Displayed counts match page 2 and removing a spare breaks the relation total', () => {
  assert.ok(bank.counts, 'Missing page 2 totals');
  assert.equal(bank.counts.get('B'), 12581);
  assert.equal(bank.counts.get('C'), 5172);
  assert.equal(bank.counts.get('P'), 5331);
  assert.equal(bank.counts.get('B1'), 3159);
  assert.equal(bank.counts.size, 38);
  const spare = bank.matches.find((m) => !m.level);
  assert.ok(spare);
  const incomplete = audit(
    bank.matches.filter((m) => m !== spare),
    bank.levels,
  );
  assert.ok(incomplete.problems.some((p) => p.startsWith(spare.rel + ' count')));
});

void test('Duplicate IDs, wrong prefixes, zero and unpadded match IDs are errors', () => {
  const first = bank.matches[0],
    board = bank.levels[0];
  assert.ok(first && board);
  const rows = [first, first, ...['C-00002', 'B-123', 'B-00000'].map((id) => ({ ...first, id }))];
  const result = audit(rows, [board, board]);
  assert.ok(
    result.problems.includes('duplicate match ID ' + first.id),
    'Duplicate match ID silently overwritten',
  );
  for (const id of ['C-00002', 'B-123', 'B-00000'])
    assert.ok(result.problems.includes('invalid match ID ' + id));
  assert.ok(result.problems.includes('duplicate level ID 1'));
  assert.equal(bank.duplicateIds, 0);
});

void test('A second ID cannot hide a duplicate pair but another answer can coexist', () => {
  const first = bank.matches[0];
  assert.ok(first);
  const copied = { ...first, id: 'B-88001' };
  const another = { ...first, id: 'B-88002', p: 'a:Other' };
  const result = audit([first, copied, another], []);
  assert.equal(result.duplicatePairs, 1, 'Repeated clue and answer escaped');
  assert.ok(result.problems.includes('duplicate pair ' + first.id + ' ' + copied.id));
  assert.equal(bank.duplicatePairs, 0);
});

void test('The file reader rejects a BOM and a broken UTF-8 byte rather than silently replacing it', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'bank-utf8-'));
  t.after(() => {
    rmSync(dir, { recursive: true, force: true });
  });
  for (const file of ['matches.json', 'levels.json']) {
    for (const name of ['matches.json', 'levels.json'])
      copyFileSync(join('data', name), join(dir, name));
    const path = join(dir, file);
    writeFileSync(path, '\ufeff[]');
    assert.throws(() => readDirectory(dir), /byte-order mark/, 'BOM needs a specific diagnostic');
    writeFileSync(path, Buffer.from([91, 34, 255, 34, 93]));
    assert.throws(() => readDirectory(dir), /UTF-8/);
  }
});

void test('An empty clue and an empty answer each retain their match ID on rejection', () => {
  const first = bank.matches[0];
  assert.ok(first);
  const bad = audit(
    [
      { ...first, c: 'm:' },
      { ...first, id: 'B-99999', p: '' },
    ],
    [],
  );
  assert.ok(bad.problems.includes('match ' + first.id + ' Invalid match row'));
  assert.ok(bad.problems.includes('match B-99999 Invalid match row'));
});

void test('A dangling ID reports the exact level and absent match', () => {
  const board = bank.levels[0];
  assert.ok(board);
  const bad = audit(bank.matches, [{ ...board, ids: ['B-99999', ...board.ids.slice(1)] }]);
  assert.ok(bad.problems.includes('level 1 missing or mismatched pair B-99999'));
});

void test('A second colon survives a match and level round trip', () => {
  const first = bank.matches[0];
  assert.ok(first);
  const title = 'm:Don: The Chase Begins Again';
  const row = { ...first, c: title };
  const board = { ...bank.levels[0], pairs: [[title, row.p]], fresh: 1, tiles: 2, ids: [row.id] };
  const mini = audit([row], [board]);
  assert.equal(mini.matches[0]?.c, title);
  assert.equal(mini.levels[0]?.pairs[0][0], title);
  assert.ok(!mini.problems.some((p) => p.startsWith('level ')));
});

void test('A case-only variant on either side is reported without changing the source', () => {
  const match = bank.matches[0];
  assert.ok(match);
  const twin = { ...match, id: 'B-90001', c: match.c.toLowerCase(), p: match.p.toLowerCase() };
  const bad = audit([match, twin], []);
  assert.equal(bad.caseTwins, 2, 'Missing case twins');
  assert.ok(bad.problems.some((s) => s.includes(match.c) && s.includes(twin.c)));
  assert.deepEqual(bad.matches, [match, twin]);
  assert.equal(bank.caseTwins, 0);
});
