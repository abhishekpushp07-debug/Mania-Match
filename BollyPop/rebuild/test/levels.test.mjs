import assert from "node:assert/strict";
import test from "node:test";
import { createGame, PAIR_COUNT, play } from "../legacy/engine.mjs";
import { getLevel } from "../legacy/levels.mjs";

const starterMatches = {
  bollywood: [["Rancho", "3 Idiots"], ["Gabbar", "Sholay"], ["Geet", "Jab We Met"]],
  cricket: [["Master Blaster", "Sachin Tendulkar"], ["The Wall", "Rahul Dravid"], ["Captain Cool", "MS Dhoni"]],
  history: [["Taj Mahal", "Agra"], ["Bapu", "Mahatma Gandhi"], ["Independence Day", "15 August"]],
};

function normalize(label) {
  return label.trim().normalize().toLowerCase();
}

for (const [mode, matches] of Object.entries(starterMatches)) {
  test(`${mode} opens with short labels and recognizable pairs close together`, () => {
    const { cards } = createGame(getLevel(mode, 1));
    assert.ok(cards.every(({ text }) => text.length <= 18));
    const width = Math.sqrt(cards.length);
    for (const [left, right] of matches) {
      const a = cards.findIndex(({ text }) => text === left);
      const b = cards.findIndex(({ text }) => text === right);
      const name = `${left} / ${right}`;
      assert.ok(a >= 0 && b >= 0, name);
      assert.equal(cards[a].pair, cards[b].pair, name);
      const distance = Math.abs(a % width - b % width)
        + Math.abs(Math.floor(a / width) - Math.floor(b / width));
      assert.ok(distance <= 3, name);
    }
  });

  test(`${mode} has 1000 distinct, deterministic, playable boards`, () => {
    const compositions = new Set();
    let previousPairs = new Set();
    let previousLabels = new Set();
    for (let number = 1; number <= 1000; number += 1) {
      const board = getLevel(mode, number);
      const name = `${mode} level ${number}`;
      assert.equal(board.mode, mode, name);
      assert.equal(board.number, number, name);
      assert.equal(board.pairs.length, PAIR_COUNT, name);
      assert.deepEqual(board, getLevel(mode, number), name);

      const labels = board.pairs.flatMap(({ left, right }) => [left, right]);
      assert.ok(labels.every((label) => label.trim().length > 0), name);
      const uniqueLabels = new Set(labels.map(normalize));
      assert.equal(labels.length, uniqueLabels.size, name);

      const pairKeys = board.pairs.map(({ left, right }) =>
        JSON.stringify([normalize(left), normalize(right)].sort()));
      const composition = pairKeys.sort().join("\n");
      assert.ok(!compositions.has(composition), `${name} repeats an earlier board`);
      compositions.add(composition);
      assert.ok(pairKeys.every((key) => !previousPairs.has(key)), `${name} repeats a pair from the previous level`);
      const repeatedLabels = [...uniqueLabels].filter((label) => previousLabels.has(label));
      assert.ok(repeatedLabels.length <= 8, `${name} repeats ${repeatedLabels.length} labels from the previous level`);
      previousPairs = new Set(pairKeys);
      previousLabels = uniqueLabels;

      let game = createGame(board);
      for (const [pair, { left, right }] of board.pairs.entries()) {
        const leftIndex = game.cards.findIndex((card) => card.pair === pair && card.side === "left");
        const rightIndex = game.cards.findIndex((card) => card.pair === pair && card.side === "right");
        assert.equal(game.cards[leftIndex]?.text, left, name);
        assert.equal(game.cards[rightIndex]?.text, right, name);
        game = play(game, leftIndex, rightIndex);
      }

      assert.equal(game.status, "won", name);
      assert.equal(game.matchedPairs, PAIR_COUNT, name);
      assert.ok(game.cards.every((card) => card.cleared), name);
    }
  });
}

test("level lookup rejects unsupported modes and level numbers", () => {
  assert.throws(() => getLevel("unknown", 1), RangeError);
  assert.throws(() => getLevel("constructor", 1), RangeError);
  for (const number of [0, 1001, 1.5, "1", NaN, undefined]) {
    assert.throws(() => getLevel("bollywood", number), RangeError);
  }
});

test("every topic uses 228 pairs with no duplicates across the catalog, even in reverse", () => {
  const catalog = new Set();
  for (const mode of Object.keys(starterMatches)) {
    const topic = new Set();
    for (let n = 1; n <= 1000; n++) {
      for (const { left, right } of getLevel(mode, n).pairs) {
        topic.add(JSON.stringify([normalize(left), normalize(right)].sort()));
      }
    }
    assert.equal(topic.size, 228);
    for (const key of topic) {
      assert.ok(!catalog.has(key), key);
      catalog.add(key);
    }
  }
});
