import assert from 'node:assert/strict';
import { loadGuide } from './guide.mjs';
import { parseLevel } from '../core/src/data.ts';
import { buildTiles } from '../core/src/engine.ts';
import rows from '../data/levels.json' with { type: 'json' };

// Walk down from each root so an error tracing ancestors cannot validate itself.
function expectedTiles(level) {
  const keys = [...new Set(level.pairs.flat())];
  const owned = new Set(level.pairs.map(([child]) => child));
  assert.equal(owned.size, level.pairs.length, `Repeated child in level ${level.id}`);
  const queue = keys.filter((key) => !owned.has(key)).map((key) => [key, null, key]);
  const expected = [];
  for (const [key, owner, root] of queue) {
    const children = level.pairs.filter(([, parent]) => parent === key);
    for (const [child] of children) queue.push([child, key, root]);
    const id = keys.indexOf(key);
    const [tag, ...words] = key.split(':');
    const base = { id, key, tag, text: words.join(':'), owner, root };
    const need = owner === null && children.length > 2 ? 2 : children.length;
    expected[id] = need
      ? { ...base, kind: 'answer', charge: 0, need }
      : { ...base, kind: 'clue', rank: 1 };
  }
  assert.equal(queue.length, level.tiles, `Unreachable key in level ${level.id}`);
  return expected;
}

const { engine: guide } = await loadGuide();
const seen = new Set();
const totals = { B: 0, C: 0, P: 0 };
let count = 0;
for (const row of rows) {
  const level = parseLevel(row);
  const expected = expectedTiles(level);
  const actual = buildTiles(structuredClone(level));
  assert.deepEqual(actual, expected, `Tile rules failed in level ${level.id}`);
  assert.deepEqual(actual, guide.buildTiles(level), `Guide mismatch in level ${level.id}`);
  seen.add(level.id);
  totals[level.mode]++;
  count += actual.length;
}
assert.equal(seen.size, 3000);
assert.deepEqual(totals, { B: 1000, C: 1000, P: 1000 });
console.log(seen.size, 'deals matched the archived guide', totals);
console.log(
  count,
  'tiles, one per key. Checked id, tag, text, kind, owner, root, rank, charge and need.',
);
