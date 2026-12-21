import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parseMatch } from '../src/data.ts';
import { buildTruth } from '../src/truth.ts';

const raw: unknown = JSON.parse(
  readFileSync(new URL('../../data/matches.json', import.meta.url), 'utf8'),
);
assert.ok(Array.isArray(raw));
const matches = raw.map(parseMatch);
const bank = buildTruth(matches);

void test('All 23,084 printed pairs are unique in the truth set', () => {
  assert.equal(matches.length, 23084);
  assert.equal(bank.size, matches.length);
  const first = matches[0];
  assert.ok(first);
  assert.equal(buildTruth([first, first]).size, 1);
  assert.throws(() => buildTruth([{ c: 'm:A|B', p: 'a:C' }]), RangeError);
});

void test('Five printed pairs fit and five shifted answers do not', () => {
  const examples = [
    ['m:Darr', 'a:SRK'],
    ['m:Lagaan', 'a:Aamir'],
    ['n:Mahi', 'p:Dhoni'],
    ['j:INC', 'z:Hand'],
    ['q:Swaraj is my birthright and I shall have it', 'l:Tilak'],
  ] as const;
  for (const [i, [clue, answer]] of examples.entries()) {
    assert.ok(bank.fits(clue, answer));
    const next = examples[(i + 1) % examples.length];
    assert.ok(next);
    assert.equal(bank.fits(clue, next[1]), false);
  }
  assert.equal(bank.fits('m:darr', 'a:SRK'), false);
});

void test('One Mother India card has four valid star answers', () => {
  const actors = bank.answersOf('m:Mother India').filter((key) => key.startsWith('a:'));
  assert.deepEqual(actors.sort(), ['a:Nargis', 'a:Raaj Kumar', 'a:Rajendra', 'a:Sunil Dutt']);
  assert.deepEqual(bank.answersOf('m:Unknown'), []);
  assert.equal(new Set(actors).size, 4);
});

void test('SRK has over twenty clues, and a caller cannot erase the lookup', () => {
  const first = bank.cluesOf('a:SRK');
  assert.equal(first.length, 82);
  for (const movie of ['m:Darr', 'm:DDLJ', 'm:Jawan']) assert.ok(first.includes(movie));
  first.length = 0;
  assert.equal(bank.cluesOf('a:SRK').length, 82);
  assert.deepEqual(bank.cluesOf('a:Unknown'), []);
});

void test('One million fits calls check both accepted and reversed draft pairs', () => {
  let accepted = 0;
  let reversed = 0;
  for (let i = 0; i < 500000; i++) {
    const row = matches[i % matches.length];
    if (!row) throw new Error('Missing pair');
    if (bank.fits(row.c, row.p)) accepted++;
    if (bank.fits(row.p, row.c)) reversed++;
  }
  assert.equal(accepted, 500000);
  assert.equal(reversed, 0);
});

void test('A song retains each singer alongside the film credit', () => {
  const song = 'g:Dola Re Dola';
  const answers = bank.answersOf(song);
  assert.ok(answers.includes('s:Shreya'));
  assert.ok(answers.includes('s:Kavita K'));
  assert.equal(answers.filter((a) => a.startsWith('s:')).length, 3);
});

void test('A movie can be a song answer and a clue for an actor', () => {
  const movie = 'm:Devdas (2000s)';
  assert.ok(bank.fits('g:Dola Re Dola', movie));
  assert.ok(bank.fits(movie, 'a:SRK'));
  assert.ok(!bank.fits('g:Dola Re Dola', 'a:SRK'));
});

void test('Upper and lower case spellings keep their separate credits during review', () => {
  const small = buildTruth([
    { c: 'm:Example', p: 'a:One' },
    { c: 'm:example', p: 'a:Two' },
  ]);
  assert.equal(small.size, 2);
  assert.deepEqual(small.answersOf('m:Example'), ['a:One']);
  assert.deepEqual(small.answersOf('m:example'), ['a:Two']);
  assert.equal(small.fits('m:Example', 'a:Two'), false);
});
