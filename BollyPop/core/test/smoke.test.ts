import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sameKey } from '../src/key.ts';

void test('Two tiles for the same movie still match after moving', () => {
  const film = { key: 'm:Darr', position: 3 };
  const moved = { ...film, position: 8 };
  assert.ok(sameKey(film, moved));
  assert.equal(sameKey(film, { key: 'm:Swades' }), false);
  assert.equal(sameKey(film, { key: 's:Darr' }), false);
});
