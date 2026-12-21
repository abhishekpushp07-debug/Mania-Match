import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildTruth } from '../core/src/truth.ts';
import { parseMatch } from '../core/src/data.ts';

const records = new URL('../data/matches.json', import.meta.url);
const rows = JSON.parse(readFileSync(records, 'utf8')).map(parseMatch);
const bank = buildTruth(rows);
assert.equal(rows.length, 23084);
assert.equal(bank.size, rows.length);
const times = new Float64Array(rows.length);
const counts = { B: 0, C: 0, P: 0 };
for (let index = 0; index < rows.length; index++) {
  const row = rows[index];
  const start = performance.now();
  const found = bank.fits(row.c, row.p);
  times[index] = performance.now() - start;
  assert.ok(found, row.id);
  counts[row.mode]++;
}
const slowest = Math.max(...times);
const id = rows[times.indexOf(slowest)].id;
times.sort();
const elapsed = times.reduce((sum, time) => sum + time, 0);
console.log(JSON.stringify({
  runtime: process.version, pairs: rows.length, counts, maxMs: slowest,
  slowestID: id, p99Ms: times[Math.floor(rows.length * 0.99)], meanMs: elapsed / rows.length,
  atLeastOneMs: times.filter(time => time >= 1).length,
}, null, 2));
assert.ok(slowest < 1, 'A lookup reached one millisecond');
