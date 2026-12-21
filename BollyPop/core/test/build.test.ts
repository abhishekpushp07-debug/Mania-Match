import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildTiles } from '../src/engine.ts';
import type { Level, Tile } from '../src/types.ts';

function deal(pairs: Level['pairs']): Tile[] {
  const board = { cols: 5, rows: 5, moves: 0, strikes: 5 };
  return buildTiles({ id: 1, mode: 'B', rel: 'B1+B5', ...board, pairs });
}

type Label = [id: number, key: string, tag: string, text: string];

function clue([id, key, tag, text]: Label, owner: string, root: string): Tile {
  return { id, key, tag, text, kind: 'clue', owner, root, rank: 1 };
}

function answer(
  [id, key, tag, text]: Label,
  owner: string | null,
  root: string,
  need: number,
): Tile {
  return { id, key, tag, text, kind: 'answer', owner, root, charge: 0, need };
}

void test('Both labels keep punctuation after the first colon', () => {
  const tiles = deal([['d:Don: line', 'm:Don: The Chase']]);
  assert.deepEqual(tiles, [
    clue([0, 'd:Don: line', 'd', 'Don: line'], 'm:Don: The Chase', 'm:Don: The Chase'),
    answer([1, 'm:Don: The Chase', 'm', 'Don: The Chase'], null, 'm:Don: The Chase', 1),
  ]);
});

void test('A title song and its film have the same text but different keys', () => {
  const tiles = deal([
    ['g:Dil Se', 'm:Dil Se'],
    ['g:Chaiyya Chaiyya', 'm:Dil Se'],
  ]);
  assert.deepEqual(tiles, [
    clue([0, 'g:Dil Se', 'g', 'Dil Se'], 'm:Dil Se', 'm:Dil Se'),
    answer([1, 'm:Dil Se', 'm', 'Dil Se'], null, 'm:Dil Se', 2),
    clue([2, 'g:Chaiyya Chaiyya', 'g', 'Chaiyya Chaiyya'], 'm:Dil Se', 'm:Dil Se'),
  ]);
});

void test('Interleaved film credits keep separate roots and first-seen ids', () => {
  const tiles = deal([
    ['m:Darr', 'a:SRK'],
    ['m:Lagaan', 'a:Aamir'],
    ['m:Swades', 'a:SRK'],
    ['m:Pathaan', 'a:SRK'],
  ]);
  assert.deepEqual(tiles, [
    clue([0, 'm:Darr', 'm', 'Darr'], 'a:SRK', 'a:SRK'),
    answer([1, 'a:SRK', 'a', 'SRK'], null, 'a:SRK', 2),
    clue([2, 'm:Lagaan', 'm', 'Lagaan'], 'a:Aamir', 'a:Aamir'),
    answer([3, 'a:Aamir', 'a', 'Aamir'], null, 'a:Aamir', 1),
    clue([4, 'm:Swades', 'm', 'Swades'], 'a:SRK', 'a:SRK'),
    clue([5, 'm:Pathaan', 'm', 'Pathaan'], 'a:SRK', 'a:SRK'),
  ]);
});

void test('A film listed before its songs needs all three songs', () => {
  const tiles = deal([
    ['m:Lagaan', 'a:Aamir'],
    ['g:Mitwa', 'm:Lagaan'],
    ['g:Ghanan Ghanan', 'm:Lagaan'],
    ['g:Radha Kaise Na Jale', 'm:Lagaan'],
  ]);
  assert.deepEqual(tiles, [
    answer([0, 'm:Lagaan', 'm', 'Lagaan'], 'a:Aamir', 'a:Aamir', 3),
    answer([1, 'a:Aamir', 'a', 'Aamir'], null, 'a:Aamir', 1),
    clue([2, 'g:Mitwa', 'g', 'Mitwa'], 'm:Lagaan', 'a:Aamir'),
    clue([3, 'g:Ghanan Ghanan', 'g', 'Ghanan Ghanan'], 'm:Lagaan', 'a:Aamir'),
    clue([4, 'g:Radha Kaise Na Jale', 'g', 'Radha Kaise Na Jale'], 'm:Lagaan', 'a:Aamir'),
  ]);
});

void test('Two films listed before their shared actor each own a song', () => {
  const tiles = deal([
    ['g:Gerua', 'm:Dilwale'],
    ['g:Chaleya', 'm:Jawan'],
    ['m:Jawan', 'a:SRK'],
    ['m:Dilwale', 'a:SRK'],
  ]);
  assert.deepEqual(tiles, [
    clue([0, 'g:Gerua', 'g', 'Gerua'], 'm:Dilwale', 'a:SRK'),
    answer([1, 'm:Dilwale', 'm', 'Dilwale'], 'a:SRK', 'a:SRK', 1),
    clue([2, 'g:Chaleya', 'g', 'Chaleya'], 'm:Jawan', 'a:SRK'),
    answer([3, 'm:Jawan', 'm', 'Jawan'], 'a:SRK', 'a:SRK', 1),
    answer([4, 'a:SRK', 'a', 'SRK'], null, 'a:SRK', 2),
  ]);
});

void test('A key used as both clue and answer gets just one answer tile', () => {
  const tiles = deal([
    ['g:Gerua', 'm:Dilwale'],
    ['m:Dilwale', 'a:SRK'],
  ]);
  assert.deepEqual(
    tiles.filter((tile) => tile.key === 'm:Dilwale'),
    [answer([1, 'm:Dilwale', 'm', 'Dilwale'], 'a:SRK', 'a:SRK', 1)],
  );
});

void test('A top answer with one direct clue needs one link even if that clue owns two songs', () => {
  const tiles = deal([
    ['g:Gerua', 'm:Dilwale'],
    ['m:Dilwale', 'a:SRK'],
    ['g:Janam Janam', 'm:Dilwale'],
  ]);
  assert.deepEqual(tiles[2], answer([2, 'a:SRK', 'a', 'SRK'], null, 'a:SRK', 1));
});

void test('A three-step ladder keeps each direct owner and one common root', () => {
  const tiles = deal([
    ['m:Lagaan', 'a:Aamir'],
    ['s:Udit', 'g:Mitwa'],
    ['g:Mitwa', 'm:Lagaan'],
  ]);
  assert.deepEqual(tiles, [
    answer([0, 'm:Lagaan', 'm', 'Lagaan'], 'a:Aamir', 'a:Aamir', 1),
    answer([1, 'a:Aamir', 'a', 'Aamir'], null, 'a:Aamir', 1),
    clue([2, 's:Udit', 's', 'Udit'], 'g:Mitwa', 'a:Aamir'),
    answer([3, 'g:Mitwa', 'g', 'Mitwa'], 'm:Lagaan', 'a:Aamir', 1),
  ]);
});
