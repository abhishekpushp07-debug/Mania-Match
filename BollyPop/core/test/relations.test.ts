import assert from 'node:assert/strict';
import { test } from 'node:test';
import { relations } from '../src/relations.ts';

void test('All 35 fact types from the printed appendix map to the guide tags', () => {
  assert.equal(relations.size, 35);
  const modes = new Set([...relations.values()].map((r) => r.mode));
  assert.deepEqual(modes, new Set(['B', 'C', 'P']));
  for (const [mode, n] of [
    ['B', 11],
    ['C', 12],
    ['P', 12],
  ] as const) {
    for (let i = 1; i <= n; i++) {
      const row = relations.get(mode + String(i));
      assert.ok(row);
      assert.equal(row.mode, mode);
      assert.match(row.label, /^.+ > .+$/);
      assert.match(row.clue + row.answer, /^[a-z]{2}$/);
    }
  }
  assert.equal(relations.get('B1')?.answer, 'a');
  assert.equal(relations.get('B5')?.clue, 'g');
  assert.equal(relations.get('C3')?.answer, 'i');
  assert.equal(relations.get('P11')?.clue, 'j');
});
