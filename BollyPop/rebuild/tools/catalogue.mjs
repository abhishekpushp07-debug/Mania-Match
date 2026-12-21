// Read-only export. Redirect this to a fresh file to preserve reviewers' notes.
import { getGroups } from '../public/match-bank.mjs';

const topics = ['bollywood', 'cricket', 'politics'];
const captions = new Map();

function collect(topic, level, { clues, answer, facts, sources }) {
  for (const [i, clue] of clues.entries()) {
    const trivia = facts[i];
    const key = JSON.stringify([topic, trivia]);
    const { page, section, row } = sources[i];
    const item = captions.get(key) ?? {
      topic, trivia, clue, answer, first: level, count: 0, references: new Set(),
    };
    if (item.clue !== clue || item.answer !== answer) {
      throw new Error('One caption refers to different labels in ' + topic + ' at ' + level);
    }
    item.count++;
    item.references.add(`p${page} section ${section} row ${row}`);
    captions.set(key, item);
  }
}

function cell(value) {
  const s = String(value);
  const safe = /^\s*[=+@-]/.test(s) ? "'" + s : s;
  return '"' + safe.replaceAll('"', '""') + '"';
}

for (const topic of topics) {
  for (let level = 1; level <= 1000; level++) {
    for (const group of getGroups(topic, level)) collect(topic, level, group);
  }
}
console.log('topic,first_level,clue,answer,trivia,appearances,book_references,source_1,source_2,reviewer,status');
for (const { topic, first, clue, answer, trivia, count, references } of captions.values()) {
  console.log([topic, first, clue, answer, trivia, count, [...references].join(' / '),
    '', '', '', 'Pending'].map(cell).join(','));
}
