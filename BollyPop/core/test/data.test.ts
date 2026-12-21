import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseMatch, parseLevel, type LevelRow, type Match } from '../src/data.ts';

const sample: Match = {
  id: 'B-00001',
  mode: 'B',
  rel: 'B1',
  c: 'm:Darr',
  p: 'a:SRK',
  d: 0.5,
  src: 'book:14:5:283',
  level: 1,
};

void test('A printed film and star survive the match file format', () => {
  const row: unknown = JSON.parse(JSON.stringify(sample));
  assert.deepEqual(parseMatch(row), sample);
  assert.equal(parseMatch({ ...sample, level: 0 }).level, 0);
  for (const bad of [
    null,
    {},
    [],
    { ...sample, mode: 'X' },
    { ...sample, d: Infinity },
    { ...sample, level: -1 },
    { ...sample, level: 1001 },
    { ...sample, src: '' },
    { ...sample, c: 'Darr' },
    { ...sample, p: 'a: ' },
  ]) {
    assert.throws(() => parseMatch(bad), RangeError);
  }
});

const board: LevelRow = {
  id: 1,
  mode: 'B',
  rel: 'B1',
  cols: 5,
  rows: 5,
  moves: 0,
  strikes: 5,
  pairs: [[sample.c, sample.p]],
  n: 1,
  fresh: 1,
  tiles: 2,
  d: 0.5,
  ids: [sample.id],
  chains: 0,
};

void test('A guide level keeps pair order and bank IDs with five lives', () => {
  const row: unknown = JSON.parse(JSON.stringify(board));
  assert.deepEqual(parseLevel(row), board);
  for (const bad of [
    null,
    {},
    { ...board, pairs: [] },
    { ...board, pairs: [['m:Darr']] },
    { ...board, cols: 4 },
    { ...board, moves: -1 },
    { ...board, n: 0 },
    { ...board, tiles: 3 },
    { ...board, strikes: 6 },
    { ...board, ids: [] },
    { ...board, ids: [42] },
    { ...board, fresh: 2 },
    { ...board, id: 2 },
    { ...board, chains: -1 },
  ]) {
    assert.throws(() => parseLevel(bad), RangeError);
  }
});
