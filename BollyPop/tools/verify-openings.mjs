import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadGuide } from './guide.mjs';
import { parseLevel } from '../core/src/data.ts';
import { findPair, hasMove, newGame } from '../core/src/engine.ts';

function verifyOpening(row, guide) {
  const level = parseLevel(row);
  const original = structuredClone(level);
  const label = `Level ${level.id}`;
  const state = newGame(level);
  assert.deepEqual(newGame(level), state, `${label} repeat differs`);
  assert.deepEqual(level, original, `${label} input changed`);
  const reference = guide.newGame(structuredClone(original));
  assert.deepEqual(state, reference, `${label} guide state differs`);
  assert.deepEqual(findPair(state), guide.findPair(reference), `${label} first legal pair differs`);
  assert.ok(hasMove(state), `${label} lacks an opening move`);

  const size = level.cols * level.rows;
  const occupied = state.cells.filter((cell) => cell !== null).length;
  assert.equal(state.cells.length, size, `${label} board capacity`);
  assert.equal(occupied, Math.min(size, level.tiles), `${label} filled cells`);
  assert.equal(state.deck.length, level.tiles - occupied, `${label} waiting tiles`);
  return occupied;
}

function verifyCampaigns(guide) {
  const levelsFile = new URL('../data/levels.json', import.meta.url);
  const levels = JSON.parse(readFileSync(levelsFile, 'utf8'));
  assert.ok(Array.isArray(levels));
  assert.equal(levels.length, 3000);
  const counts = { partial: 0, exact: 0, deck: 0 };
  const ids = new Set();
  for (const row of levels) {
    const occupied = verifyOpening(row, guide);
    ids.add(row.id);
    if (occupied < 25) counts.partial++;
    else if (row.tiles === 25) counts.exact++;
    else counts.deck++;
  }
  assert.equal(ids.size, levels.length, 'Duplicate level IDs');
  console.log(
    `PASS ${ids.size} printed-guide openings match board and deck order, counters, and moves`,
  );
  console.log(
    `${counts.partial} partial boards, ${counts.exact} exact fills, ${counts.deck} with waiting tiles`,
  );
  console.log(`PASS all ${ids.size} level inputs unchanged after repeated starts`);
}

verifyCampaigns((await loadGuide()).engine);
