import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, hintMatch, playMatch, previewSlide, slideTarget } from '../public/match-engine.mjs';
import { deals } from '../public/deals.mjs';
import { getGroups } from '../public/match-bank.mjs';

test('Landing signs predict the actual first contact, including stacks and staged groups', () => {
  const count = { slide: 0, join: 0, blast: 0, packed: 0 };
  for (const topic of Object.keys(deals)) {
    for (const level of [1, 2, 10, 20, 21, 50, 51, 200, 201, 610, 999, 1000]) {
      let state = createMatch(getGroups(topic, level), deals[topic][level-1][0], level, true);
      while (state.status === 'playing' && state.moves < 40) {
        const before = JSON.stringify(state);
        for (const [a, tile] of state.cells.entries()) {
          if (!tile) continue;
          for (let b = 0; b < 25; b++) {
            const sign = previewSlide(state, a, b);
            if (slideTarget(state, a, b) !== b) {
              assert.equal(sign, null);
              continue;
            }
            const { events } = playMatch(state, { a, b });
            const hit = events.find(e => ['merge','pair','blast'].includes(e.type));
            const expected = !hit ? 'slide' : hit.type === 'merge' ? 'join' : 'blast';
            assert.equal(sign, expected, [topic, level, state.moves, a, b].join('/'));
            count[sign]++;
            if (tile.packed) count.packed++;
          }
        }
        assert.equal(JSON.stringify(state), before);
        state = playMatch(state, hintMatch(state)).state;
      }
    }
  }
  for (const n of Object.values(count)) assert.ok(n > 0);
  console.log('Preview checks', count);
});
