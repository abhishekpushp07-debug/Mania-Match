import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createGame, play } from '../legacy/engine.mjs';
import { getLevel } from '../legacy/levels.mjs';
import { recordResult } from '../server/results.mjs';
import { openResultsStore } from '../server/sqlite.mjs';

const TOTAL_WINS = 1_000_000;
const BATCH_SIZE = 10_000;
const PROGRESS_INTERVAL = 100_000;
const modes = ['bollywood', 'cricket', 'history'];

function makeTranscript(mode, number, mistakes) {
  let state = createGame(getLevel(mode, number));
  const moves = [];
  for (let attempt = 0; attempt < mistakes; attempt += 1) {
    const first = state.cards.findIndex((card) => card.pair >= 0 && !card.cleared);
    const other = state.cards.findIndex((card) => card.pair >= 0 && !card.cleared && card.pair !== state.cards[first].pair);
    moves.push([first, other]);
    state = play(state, first, other);
  }

  const pairStart = new Map();
  for (const [index, card] of state.cards.entries()) {
    if (card.pair < 0 || card.cleared) continue;
    if (pairStart.has(card.pair)) moves.push([pairStart.get(card.pair), index]);
    else pairStart.set(card.pair, index);
  }
  return { mode, number, moves, score: 1200 - 400 * mistakes, stars: 3 - mistakes };
}

async function submit(index, template, store, updated) {
  const { mode, number, moves, score, stars } = template;
  const player = `00000000-0000-4000-8000-${index.toString(16).padStart(12, '0')}`;
  const response = await recordResult(JSON.stringify({ player, mode, number, moves }), store);
  assert.equal(response.status, 200);
  assert.deepEqual(JSON.parse(response.body), { player, mode, number, score, stars, updated });
}

function verifyDatabase(filename, expectedScore, expectedStars) {
  const db = new DatabaseSync(filename, { readOnly: true });
  try {
    const totals = db.prepare(`
      SELECT count(*) AS wins, count(DISTINCT player) AS players, sum(score) AS score, sum(stars) AS stars
      FROM results
    `).get();
    assert.deepEqual({ ...totals }, { wins: TOTAL_WINS, players: TOTAL_WINS, score: expectedScore, stars: expectedStars });

    const levels = db.prepare('SELECT mode, number, count(*) AS wins FROM results GROUP BY mode, number').all();
    assert.equal(levels.length, modes.length * 1000);
    const levelWins = new Map(levels.map(({ mode, number, wins }) => [`${mode}#${number}`, wins]));
    for (const [offset, mode] of modes.entries()) {
      for (let number = 1; number <= 1000; number += 1) {
        const index = offset * 1000 + number - 1;
        const expectedWins = Math.ceil((TOTAL_WINS - index) / levels.length);
        assert.equal(levelWins.get(`${mode}#${number}`), expectedWins);
      }
    }
    return { ...totals, levels: levels.length };
  } finally {
    db.close();
  }
}

const started = performance.now();
const directory = await mkdtemp(join(tmpdir(), 'mania-volume-'));
const filename = join(directory, 'results.sqlite');
let store;
try {
  const levels = modes.flatMap((mode) => Array.from({ length: 1000 }, (_, index) => (
    [0, 1, 2].map((mistakes) => makeTranscript(mode, index + 1, mistakes))
  )));
  const templateFor = (index) => levels[index % levels.length][Math.floor(index / levels.length) % 3];
  let expectedScore = 0;
  let expectedStars = 0;
  store = openResultsStore(filename);

  for (let start = 0; start < TOTAL_WINS; start += BATCH_SIZE) {
    const end = Math.min(start + BATCH_SIZE, TOTAL_WINS);
    await store.transaction(async () => {
      for (let index = start; index < end; index += 1) {
        const template = templateFor(index);
        await submit(index, template, store, true);
        expectedScore += template.score;
        expectedStars += template.stars;
      }
    });
    if (end % PROGRESS_INTERVAL === 0) {
      console.log(`Stored ${end.toLocaleString('en-US')} sequential wins in ${Math.round((performance.now() - started) / 1000)}s`);
    }
  }
  store.close();
  store = null;

  store = openResultsStore(filename);
  const samples = [0, 1000, 2000, 3000, 6000, 13_337, 50_000, 123_456, 333_333, 666_666, 900_000, TOTAL_WINS - 1];
  for (const index of samples) await submit(index, templateFor(index), store, false);
  store.close();
  store = null;

  const totals = verifyDatabase(filename, expectedScore, expectedStars);
  console.log(JSON.stringify({
    ...totals,
    duplicateSamples: samples.length,
    elapsedSeconds: Math.round((performance.now() - started) / 100) / 10,
    scope: 'sequential local recordResult and SQLite volume',
  }));
} finally {
  store?.close();
  await rm(directory, { recursive: true, force: true });
}
