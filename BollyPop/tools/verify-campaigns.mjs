import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { loadGuide } from './guide.mjs';
import { readDirectory } from './check-data.ts';
import { buildTruth } from '../core/src/truth.ts';

function checkColourGame() {
  const output = execFileSync(process.execPath, ['rebuild/tools/match-playtest.mjs'], {
    encoding: 'utf8',
  });
  const { campaigns } = JSON.parse(output);
  assert.deepEqual(campaigns.map((c) => c.topic).sort(), ['bollywood', 'cricket', 'politics']);
  for (const c of campaigns) {
    assert.equal(c.solvedAndReplayed, 1000);
    assert.equal(c.distinctLayouts, 1000);
    console.log(c.topic, c.solvedAndReplayed, 'colour boards cleared and replayed');
  }
  console.log('V7 colour boards — 3,000 of 3,000 cleared');
}

function checkPrintedDeals({ solver, level: rules }) {
  const { matches, levels, problems } = readDirectory('data');
  assert.deepEqual(problems, []);
  const { fits } = buildTruth(matches);
  const { solve } = solver;
  const { validateLevel, strands } = rules;
  const counts = { B: 0, C: 0, P: 0 };
  for (const level of levels) {
    const errors = [...validateLevel(level, 5, 22), ...strands(level, fits)];
    assert.deepEqual(errors, [], 'Conflicting level ' + level.id + ' ' + errors.join(', '));
    assert.equal(solve(level).won, true, 'Guide solver lost level ' + level.id);
    counts[level.mode]++;
  }
  assert.deepEqual(counts, { B: 1000, C: 1000, P: 1000 });
  console.log('Reconstructed guide deals — 3,000 of 3,000 cleared', counts);
}

checkPrintedDeals(await loadGuide());
checkColourGame();
