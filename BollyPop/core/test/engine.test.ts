import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildTiles, openingBoard } from '../src/engine.ts';
import type { Cell, Level } from '../src/types.ts';

const level: Level = {
  id: 7,
  cols: 5,
  rows: 5,
  rel: 'film to actor',
  moves: 20,
  strikes: 5,
  mode: 'B',
  pairs: [
    ['m:Darr', 'a:SRK'],
    ['m:Swades', 'a:SRK'],
  ],
};
const seats: Cell[] = [...buildTiles(level), ...Array<Cell>(22).fill(null)];
void test('Two players starting level seven see the same board and gaps', () => {
  const first = openingBoard(level, seats);
  const next = openingBoard({ ...level }, structuredClone(seats));
  assert.deepEqual(first, next);
  assert.notStrictEqual(first, next);
  assert.notDeepEqual(first, openingBoard({ ...level, id: 8 }, seats));
  assert.throws(() => openingBoard(level, []), RangeError);
  assert.equal(first.length, 25);
  assert.equal(first.filter(Boolean).length, 3);
});

const films: Level = {
  ...level,
  pairs: [
    ['m:Darr', 'a:SRK'],
    ['m:Swades', 'a:SRK'],
    ['m:DDLJ', 'a:SRK'],
    ['m:Jawan', 'a:SRK'],
    ['m:Lagaan', 'a:Aamir'],
    ['m:Dangal', 'a:Aamir'],
    ['m:PK', 'a:Aamir'],
    ['m:Sholay', 'a:Big B'],
    ['m:Deewaar', 'a:Big B'],
    ['m:Paa', 'a:Big B'],
  ],
};

void test('Ten film credits with three shared stars produce thirteen distinct tiles', () => {
  const tiles = buildTiles(films);
  assert.equal(tiles.length, 13);
  assert.deepEqual(new Set(tiles.map((t) => t.key)), new Set(films.pairs.flat()));
});

const ladder: Level = {
  ...level,
  pairs: [
    ['g:Dola Re Dola', 'm:Devdas'],
    ['m:Devdas', 'a:SRK'],
  ],
};

void test('A film that has a song is an answer even when it points to a star', () => {
  assert.deepEqual(
    buildTiles(ladder).map((t) => [t.key, t.kind]),
    [
      ['g:Dola Re Dola', 'clue'],
      ['m:Devdas', 'answer'],
      ['a:SRK', 'answer'],
    ],
  );
});

void test('Owners preserve every immediate edge and disappear at the top', () => {
  const owners = new Map(buildTiles(ladder).map((t) => [t.key, t.owner]));
  assert.equal(owners.get('g:Dola Re Dola'), 'm:Devdas');
  assert.equal(owners.get('m:Devdas'), 'a:SRK');
  assert.equal(owners.get('a:SRK'), null);
  for (const tile of buildTiles(films)) {
    const edge = films.pairs.find(([key]) => key === tile.key);
    assert.equal(tile.owner, edge?.[1] ?? null);
  }
  assert.throws(
    () =>
      buildTiles({
        ...level,
        pairs: [
          ['m:Darr', 'a:SRK'],
          ['m:Darr', 'a:Sunny'],
        ],
      }),
    /owner/,
  );
});

void test('Song, film and star all point to the same root', () => {
  assert.deepEqual(
    buildTiles(ladder).map((t) => t.root),
    ['a:SRK', 'a:SRK', 'a:SRK'],
  );
  assert.throws(
    () =>
      buildTiles({
        ...level,
        pairs: [
          ['g:Loop', 'm:Loop'],
          ['m:Loop', 'g:Loop'],
        ],
      }),
    /cycle/,
  );
});

void test('Top answers need one, two, two and two links for one, two, three and six clues', () => {
  const tiles = buildTiles({
    ...level,
    pairs: [
      ['m:A', 'a:One'],
      ['m:B', 'a:Two'],
      ['m:C', 'a:Two'],
      ['m:D', 'a:Three'],
      ['m:E', 'a:Three'],
      ['m:F', 'a:Three'],
      ['m:G', 'a:Six'],
      ['m:H', 'a:Six'],
      ['m:I', 'a:Six'],
      ['m:J', 'a:Six'],
      ['m:K', 'a:Six'],
      ['m:L', 'a:Six'],
    ],
  });
  const answers = tiles.filter((t) => t.kind === 'answer');
  assert.deepEqual(
    answers.map((t) => t.need),
    [1, 2, 2, 2],
  );
  assert.ok(answers.every((t) => t.charge === 0));
});

void test('A middle film needs all three of its songs before linking to its star', () => {
  const table = buildTiles({
    ...level,
    pairs: [
      ['g:Mitwa', 'm:Lagaan'],
      ['m:Lagaan', 'a:Aamir'],
      ['g:Radha Kaise Na Jale', 'm:Lagaan'],
      ['g:Ghanan Ghanan', 'm:Lagaan'],
    ],
  });
  const middle = table.find((t) => t.key === 'm:Lagaan');
  assert.ok(middle?.kind === 'answer');
  assert.equal(middle.need, 3);
});

void test('The first colon separates a tile tag from the complete caption', () => {
  const [line] = buildTiles({ ...level, pairs: [['d:Mr. India: line', 'm:Mr. India']] });
  assert.equal(line?.tag, 'd');
  assert.equal(line.text, 'Mr. India: line');
  assert.throws(() => buildTiles({ ...level, pairs: [['d:', 'm:Mr. India']] }), RangeError);
});

void test('IDs are dense in first appearance order before shuffling', () => {
  const tiles = buildTiles(films);
  assert.deepEqual(
    tiles.map((t) => t.id),
    Array.from({ length: 13 }, (_, index) => index),
  );
  assert.deepEqual(
    tiles.slice(0, 4).map((t) => t.key),
    ['m:Darr', 'a:SRK', 'm:Swades', 'm:DDLJ'],
  );
});

void test('Every newly dealt clue starts at rank one', () => {
  for (const sample of [films, ladder]) {
    const clues = buildTiles(sample).filter((t) => t.kind === 'clue');
    assert.ok(clues.length > 0);
    assert.ok(clues.every((t) => t.rank === 1));
  }
});
