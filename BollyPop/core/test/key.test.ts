import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tagOf, textOf } from '../src/key.ts';

void test('A movie keeps its title and category, including punctuation', () => {
  assert.equal(tagOf('m:Sholay'), 'm');
  assert.equal(textOf('m:Sholay'), 'Sholay');
  assert.equal(textOf('m:Don: The Chase Begins Again'), 'Don: The Chase Begins Again');
  assert.equal(textOf('p:संविधान'), 'संविधान');
});

void test('A missing category or label cannot become a tile', () => {
  for (const bad of ['Sholay', ':film', 'm:', ' :film', 'm:  ']) {
    assert.throws(() => tagOf(bad), RangeError);
    assert.throws(() => textOf(bad), RangeError);
  }
});
