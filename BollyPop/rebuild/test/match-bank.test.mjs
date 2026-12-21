import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { getGroups, getLegacyGroups, minimumFamily } from "../public/match-bank.mjs";
import { createMatch } from "../public/match-engine.mjs";

const topics = ["bollywood", "cricket", "politics"];
// Ordered group data, captions and source references from the V6 catalogue.
const legacyDigests = {
  bollywood: "e2009d88a2656a873acf8854d7778d66d134341bdc74beec91cecac934da455a",
  cricket: "c7ef624cda56fd39429d85c39a8afc5faf12ef436931bed8fa90386d751b83ba",
  politics: "649ab879873b08f4d5b8df0fe768136496f14d5a9e12f9dfe425a91e88056842",
};
const openingShapes = {
  bollywood: [1, 5, 3, 2, 1, 1, 1, 1, 1],
  cricket: [1, 4, 3, 3, 1, 1, 1, 1, 1],
  politics: [1, 4, 3, 3, 1, 1, 1, 1, 1],
};
const ambiguousClues = {
  "Films by actor": ["Pathaan", "PK", "Lakshya", "Sanju"],
  "Films by actress": ["KKHH", "Crew", "Fashion"],
  "Songs by singer": ["Mitwa", "Tip Tip Barsa Pani", "Tujhe Dekha To"],
  "Offices and movements": ["Radhakrishnan", "Zakir Husain", "CD Deshmukh", "Nirmala Sitharaman"],
};

function key(text) {
  return text.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}

test("openers teach pairs, the six-card film family, and song credits", () => {
  const examples = {
    bollywood: [
      ["Aamir Khan", "Lagaan"],
      ["SRK", "Darr", "Swades", "DDLJ", "Chak De! India", "My Name Is Khan"],
      ["Lata Mangeshkar", "Lag Ja Gale", "Aayega Aanewala", "Ajeeb Dastan"],
    ],
    cricket: [
      ["Rohit Sharma", "Hitman"],
      ["MS Dhoni", "Captain Cool", "Mahi", "Thala", "2011 winning six"],
    ],
    politics: [
      ["BJP", "Lotus"],
      ["Mahatma Gandhi", "Bapu", "Father of the Nation", "Mahatma", "Hind Swaraj"],
    ],
  };
  for (const topic of topics) {
    const board = getGroups(topic, 1);
    assert.deepEqual(board.map(({ clues }) => clues.length), openingShapes[topic]);
    assert.deepEqual(board.slice(0, examples[topic].length).map(({ answer, clues }) => [answer, ...clues]), examples[topic]);
  }
});

test("opening facts describe each match in clue order", () => {
  const [lagaan, srk, lata] = getGroups("bollywood", 1);
  assert.deepEqual(lagaan.facts, ["Aamir Khan starred in Lagaan."]);
  assert.deepEqual(srk.sources[0], { section: 5, row: 283, page: 14 });
  assert.deepEqual(srk.facts, [
    "Shah Rukh Khan starred in Darr (1993).",
    "Shah Rukh Khan starred in Swades.",
    "Shah Rukh Khan starred in Dilwale Dulhania Le Jayenge.",
    "Shah Rukh Khan starred in Chak De! India.",
    "Shah Rukh Khan starred in My Name Is Khan.",
  ]);
  assert.equal(lata.facts[0], "Lata Mangeshkar sang Lag Ja Gale.");

  const [rohit, dhoni] = getGroups("cricket", 1);
  assert.deepEqual(rohit.facts, ["Rohit Sharma is known as Hitman."]);
  assert.equal(dhoni.facts[3], "MS Dhoni hit the winning six in the 2011 World Cup final.");

  const [bjp, gandhi] = getGroups("politics", 1);
  assert.deepEqual(bjp.facts, ["The lotus is the BJP's election symbol."]);
  assert.equal(gandhi.facts[3], "Mahatma Gandhi wrote Hind Swaraj.");
});

for (const topic of topics) {
  test(`${topic} keeps every legacy group, caption and source in order`, () => {
    const digest = createHash("sha256");
    for (let level = 1; level <= 1000; level += 1) {
      const groups = getLegacyGroups(topic, level);
      assert.equal(groups.reduce((total, { clues }) => total + 1 + clues.length, 0), 25);
      digest.update(JSON.stringify(groups) + "\n");
      if (level <= 20) assert.deepEqual(getGroups(topic, level), groups);
    }
    assert.equal(digest.digest("hex"), legacyDigests[topic]);
  });

  test(`${topic} has 1000 distinct V7 boards with gradual family and gap counts`, () => {
    const boards = new Set();
    const vocabulary = new Set();
    const groupSizes = new Set();
    const relations = new Set();
    for (let level = 1; level <= 1000; level += 1) {
      const groups = getGroups(topic, level);
      const description = `${topic} level ${level}`;
      assert.deepEqual(groups, getGroups(topic, level), description);
      assert.ok(groups.length <= 10, description);
      const labels = groups.flatMap(({ answer, clues }) => [answer, ...clues]);
      const count = level <= 20 ? 25 : 20 + Math.floor((level - 1) / 250);
      const minimum = level <= 20 ? 2 : level <= 50 ? 3 : level <= 200 ? 4 : 5;
      assert.equal(labels.length, count, description);
      assert.equal(new Set(labels.map(key)).size, count, description);
      if (level > 20) assert.equal(minimumFamily(level), minimum, description);
      assert.ok(labels.every((label) => label === label.trim() && key(label) && !/^\d+$/.test(label)), description);
      assert.ok(labels.every((label) => label.length <= 25), description);

      const composition = labels.map(key).sort().join("\n");
      assert.ok(!boards.has(composition), `${description} repeats the labels of an earlier level`);
      boards.add(composition);
      for (const label of labels) vocabulary.add(key(label));

      const state = createMatch(groups, level, level);
      assert.ok(state.cells.includes(null), description);
      if (level > 20) assert.equal(state.cells.filter(Boolean).length, count, `${description} keeps every sourced tile`);
      for (const id of new Set(state.cells.filter(Boolean).map(t => t.group))) {
        assert.equal(state.cells.filter(t => t?.group === id).length, groups[id].clues.length + 1, description);
      }
      for (const [group, { answer, clues, sources, facts, relation }] of groups.entries()) {
        assert.ok(clues.length + 1 >= minimum && clues.length <= 5, description);
        if (level > 20) {
          for (const clue of ambiguousClues[relation] ?? []) assert.ok(!clues.includes(clue), `${description} ${clue}`);
        }
        assert.equal(sources.length, clues.length, description);
        assert.equal(facts.length, clues.length, description);
        assert.equal(new Set(facts).size, clues.length, description);
        for (const fact of facts) {
          assert.ok(/^[\p{L}\d].+\.$/u.test(fact) && fact.length <= 100, `${description} ${fact}`);
          assert.doesNotMatch(fact, /\b(?:undefined|null)\b|…/, description);
        }
        groupSizes.add(clues.length + 1);
        relations.add(relation);
        for (const { section, row, page } of sources) {
          assert.ok(Number.isInteger(section) && section >= 1 && section <= 128, description);
          assert.ok(Number.isInteger(row) && row >= 1, description);
          assert.ok(Number.isInteger(page) && page >= 3 && page <= 74, description);
        }
        const tiles = state.cells.filter((tile) => tile?.group === group);
        if (!tiles.length) continue;
        assert.deepEqual(tiles.filter((tile) => tile.kind === "answer").map((tile) => tile.text), [answer], description);
        assert.deepEqual(tiles.filter((tile) => tile.kind === "clue").map((tile) => tile.text).sort(), [...clues].sort(), description);
      }
    }
    assert.ok(vocabulary.size >= 300);
    assert.deepEqual([...groupSizes].sort(), [2, 3, 4, 5, 6]);
    assert.ok(relations.size >= 3);
  });
}

test("the family thresholds start on levels 21, 51 and 201", () => {
  assert.deepEqual([1, 20, 21, 50, 51, 200, 201, 1000].map(minimumFamily), [2, 2, 3, 3, 4, 4, 5, 5]);
});

const bankFile = new URL("../../../Mania-Match-reference/bank/printed_records.csv", import.meta.url);
test("every published source reference resolves to the supplied CSV", { skip: !existsSync(bankFile) }, () => {
  const text = readFileSync(bankFile, "utf8");
  const rows = new Set();
  for (const [, section, row, page] of text.matchAll(/^[^,]+,(?:"(?:[^"]|"")*"|[^,]*),(\d+),(\d+),[^,]*,(\d+),/gm)) {
    rows.add(`${section}/${row}/${page}`);
  }
  assert.equal(rows.size, 6746);
  for (const topic of topics) {
    for (let level = 1; level <= 1000; level += 1) {
      for (const getBoard of [getGroups, getLegacyGroups]) {
        for (const { sources } of getBoard(topic, level)) {
          for (const { section, row, page } of sources) {
            assert.ok(rows.has(`${section}/${row}/${page}`), `${topic} level ${level} source ${section}/${row}/${page}`);
          }
        }
      }
    }
  }
});

test("lookup validates input and protects cached groups from mutation", () => {
  for (const topic of ["unknown", "history", "constructor", undefined]) {
    assert.throws(() => getGroups(topic, 1), RangeError);
    assert.throws(() => getLegacyGroups(topic, 1), RangeError);
  }
  for (const level of [0, 1001, 1.5, "1", NaN, undefined]) {
    assert.throws(() => getGroups("bollywood", level), RangeError);
    assert.throws(() => getLegacyGroups("bollywood", level), RangeError);
  }
  const sample = getGroups("bollywood", 1);
  sample[0].answer = "Edited";
  sample[0].clues[0] = "Edited";
  sample[0].sources[0].page = 1;
  sample[0].facts[0] = "Edited";
  assert.equal(getGroups("bollywood", 1)[0].answer, "Aamir Khan");
  assert.deepEqual(getGroups("bollywood", 1)[0].clues, ["Lagaan"]);
  assert.notEqual(getGroups("bollywood", 1)[0].sources[0].page, 1);
  assert.deepEqual(getGroups("bollywood", 1)[0].facts, ["Aamir Khan starred in Lagaan."]);
  const late = getGroups("bollywood", 201);
  const original = structuredClone(late);
  late[0].answer = "Edited";
  late[0].clues[0] = "Edited";
  late[0].sources[0].page = 1;
  late[0].facts[0] = "Edited";
  assert.deepEqual(getGroups("bollywood", 201), original);
});
