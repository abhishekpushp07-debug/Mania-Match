import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { mulberry32, rng, seedOf, shuffle } from '../src/rng.ts';

void test('The opening draw starts with the same five choices every time', () => {
  const next = mulberry32(1);
  assert.deepEqual(
    Array.from({ length: 5 }, next),
    [2693262067, 11749833, 2265367787, 4213581821, 4159151403],
  );
});

void test('A draw stays inside the board selection range on 100,000 tries', () => {
  const next = rng(1);
  const raw = mulberry32(1);
  for (let i = 0; i < 100_000; i++) {
    const draw = next();
    assert.ok(draw >= 0 && draw < 1);
    assert.equal(draw * 2 ** 32, raw());
  }
});

void test('Replaying the same level deals the same cards without changing the deck', () => {
  const deck = Object.freeze(['Darr', 'Swades', 'DDLJ', 'SRK', 'Lagaan']);
  const first = shuffle(deck, rng(7));
  assert.deepEqual(first, shuffle(deck, rng(7)));
  assert.notDeepEqual(first, deck);
  assert.deepEqual([...first].sort(), [...deck].sort());
  for (const invalid of [1, -0.1, NaN]) {
    assert.throws(() => shuffle(deck, () => invalid), RangeError);
  }
});

void test('All 24 arrangements of four tiles appear over 10,000 deals', () => {
  const draw = rng(42);
  const orders = new Set<string>();
  for (let i = 0; i < 10_000; i++) {
    orders.add(shuffle(['film', 'song', 'actor', 'singer'], draw).join('/'));
  }
  assert.equal(orders.size, 24);
});

void test('A daily board uses the same calendar day across time zones', () => {
  assert.equal(seedOf('2027-01-15'), 20270115);
  assert.equal(seedOf('2000-02-29'), 20000229);
  assert.equal(seedOf('2028-02-29'), 20280229);
  for (const bad of [
    '2027-02-29',
    '1900-02-29',
    '2028-04-31',
    '2027-13-01',
    '2027-00-01',
    '2027-01-00',
    '2027-1-15',
    '2027-01-15T00:00Z',
    '0000-01-01',
  ]) {
    assert.throws(() => seedOf(bad), RangeError);
  }
});

void test('Replaying seed 42 matches the 1,000 saved draws exactly', () => {
  const sample = readFileSync(new URL('./seed-42.json', import.meta.url), 'utf8');
  const expected: unknown = JSON.parse(sample);
  const next = rng(42);
  assert.deepEqual(Array.from({ length: 1000 }, next), expected);
});

void test('Seed zero produces a repeatable nonzero first draw', () => {
  assert.equal(rng(0)(), 1144304738 / 2 ** 32);
});

void test('Negative one wraps to the largest unsigned seed', () => {
  const draws = (seed: number) => Array.from({ length: 12 }, rng(seed));
  assert.deepEqual(draws(-1), draws(0xffffffff));
});

void test('An empty shuffle leaves the next draw untouched', () => {
  const next = rng(42);
  assert.deepEqual(shuffle([], next), []);
  assert.equal(next(), rng(42)());
});
