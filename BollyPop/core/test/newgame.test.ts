import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildTiles, newGame, findPair, hasMove } from '../src/engine.ts';
import { mulberry32 } from '../src/rng.ts';
import type { Level } from '../src/types.ts';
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
function sizedLevel(count = 31): Level {
  return {
    ...level,
    pairs: [
      ['m:Darr', 'a:SRK'],
      ...Array.from({ length: count - 2 }, (_, i): Level['pairs'][number] => [
        'm:Film ' + String(i),
        'a:SRK',
      ]),
    ],
  };
}
void test('A seed gives independent games with identical opening order', () => {
  const input = sizedLevel(25);
  const a = newGame(input);
  const b = newGame(structuredClone(input));
  assert.deepEqual(a, b);
  assert.notStrictEqual(a.cells, b.cells);
  assert.notStrictEqual(a.cells[0], b.cells[0]);
  assert.notDeepEqual(a.cells, newGame({ ...input, id: 8 }).cells);
});

void test('Thirteen distinct tiles leave twelve gaps on a five by five board', () => {
  const films = sizedLevel(13);
  const { cells } = newGame(films);
  assert.equal(cells.filter((cell) => cell === null).length, 12);
  assert.equal(cells.length, 25);
  assert.deepEqual(new Set(cells.filter(Boolean)), new Set(buildTiles(films)));
});

void test('A thirty-one tile deal reserves the final six IDs in shuffle order', () => {
  const game = newGame({ ...sizedLevel(), id: 8 });
  assert.equal(game.cells.length, 25);
  assert.deepEqual(
    game.deck.map((tile) => tile.id),
    [11, 15, 19, 8, 18, 4],
  );
});

void test('Zero moves means essentially unlimited in the printed engine', () => {
  assert.equal(newGame({ ...level, moves: 0 }).movesLeft, 1_000_000_000);
  assert.equal(newGame(level).movesLeft, 20);
});

void test('All normal deals start with five lives', () => {
  assert.equal(newGame(level).strikesLeft, 5);
  assert.equal(newGame({ ...level, strikes: 3 }).strikesLeft, 3);
});

void test('A fresh deal has no points and no streak', () => {
  const game = newGame(sizedLevel());
  assert.deepEqual([game.score, game.streak], [0, 0]);
});

void test('A fresh game is playable', () => {
  assert.equal(newGame(level).status, 'play');
});

void test('P012.15: all 300 seeded random deals open with a legal move', () => {
  const draw = mulberry32(12);
  for (let i = 0; i < 300; i++) {
    const level: Level = {
      id: draw(),
      mode: 'B',
      rel: 'film to actor',
      cols: 3 + (draw() % 3),
      rows: 3 + (draw() % 3),
      moves: 20,
      strikes: 5,
      pairs: [
        ['m:First film', 'a:First actor'],
        ...Array.from({ length: 12 + (draw() % 10) }, (_, j): Level['pairs'][number] => [
          `m:Film ${String(j)}`,
          `a:Actor ${String(j)}`,
        ]),
      ],
    };
    const { cells } = newGame(level);
    const answers = new Set(cells.flatMap((cell) => (cell?.kind === 'answer' ? [cell.key] : [])));
    assert.ok(
      cells.some((cell) => cell?.kind === 'clue' && answers.has(cell.owner)),
      `deal ${String(i + 1)} (seed ${String(level.id)}) opened without a matching pair`,
    );
  }
});
void test('Both endpoints hidden deep in the deck can open without spending a move', () => {
  const chain: Level = {
    ...level,
    id: 12,
    cols: 3,
    rows: 3,
    pairs: [
      ['c:0', 'c:1'],
      ...Array.from({ length: 13 }, (_, j): Level['pairs'][number] => [
        'c:' + String(j + 1),
        'c:' + String(j + 2),
      ]),
    ],
  };
  const game = newGame(chain);
  assert.equal(hasMove(game), true);
  assert.deepEqual(findPair(game), [1, 0]);
  assert.ok(
    game.cells.some((tile) => tile?.id === 0),
    'Entire pair in deck: clue',
  );
  assert.ok(
    game.cells.some((tile) => tile?.id === 1),
    'Entire pair in deck: answer',
  );
  assert.equal(new Set([...game.cells, ...game.deck].map((t) => t?.id)).size, 15);
  assert.deepEqual([game.movesLeft, game.strikesLeft], [20, 5]);
});

const openingLevel = { ...sizedLevel(13), moves: 0 };

void test('newGame leaves the level and every input pair untouched', () => {
  const original = structuredClone(openingLevel);
  const level = Object.freeze(structuredClone(openingLevel));
  Object.freeze(level.pairs);
  level.pairs.forEach((pair) => Object.freeze(pair));

  newGame(level);

  assert.deepEqual(level, original);
});

void test('a 3x3 opening fills nine cells and rescues the pair in deck order', () => {
  const game = newGame({ ...openingLevel, id: 9, cols: 3, rows: 3 });

  assert.equal(game.cols, 3);
  assert.equal(game.rows, 3);
  assert.deepEqual(
    game.cells.map((tile) => tile?.id),
    [1, 9, 3, 12, 0, 7, 11, 5, 6],
  );
  assert.deepEqual(
    game.deck.map((tile) => tile.id),
    [8, 10, 2, 4],
  );
  assert.equal(hasMove(game), true);
  assert.deepEqual(findPair(game, new Set(['a:SRK'])), [1, 0]);
  assert.equal(findPair(game, new Set(['a:Other'])), null);
});

void test('P012.21: thirteen tiles settle below twelve empty cells', () => {
  const { cells, deck } = newGame(sizedLevel(13));
  assert.equal(cells.length, 25);
  assert.deepEqual(
    cells.flatMap((cell, i) => (cell === null ? [i] : [])),
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 13, 14],
  );
  assert.deepEqual(deck, []);
});

void test('P012.21: exactly twenty-five tiles fill the board with no deck', () => {
  const { cells, deck } = newGame(sizedLevel(25));
  assert.equal(cells.length, 25);
  assert.ok(cells.every((cell) => cell !== null));
  assert.deepEqual(deck, []);
});

void test('P012.21: thirty-one tiles leave six waiting in their shuffled order', () => {
  const { cells, deck } = newGame(sizedLevel(31));
  assert.equal(cells.length, 25);
  assert.ok(cells.every((cell) => cell !== null));
  assert.deepEqual(
    deck.map((tile) => tile.id),
    [10, 14, 19, 28, 0, 18],
  );
});
