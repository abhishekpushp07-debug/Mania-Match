import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseMatch, parseLevel, type Match, type LevelRow } from '../core/src/data.ts';
import { relations } from '../core/src/relations.ts';
import { tagOf } from '../core/src/key.ts';

function identity(item: unknown, index: number) {
  if (item !== null && typeof item === 'object' && 'id' in item) {
    const id = item.id;
    if ((typeof id === 'string' && id.trim()) || typeof id === 'number') return String(id);
  }
  return 'row ' + String(index + 1);
}

function readRows<T>(kind: string, rows: unknown, parse: (row: unknown) => T, problems: string[]) {
  const result: T[] = [];
  if (!Array.isArray(rows) || rows.length === 0) {
    problems.push(kind + ' file needs a non-empty array');
    return result;
  }
  rows.forEach((row: unknown, index) => {
    try {
      result.push(parse(row));
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      problems.push(kind + ' ' + identity(row, index) + ' ' + error.message);
    }
  });
  return result;
}

function typedMatch(row: unknown) {
  const match = parseMatch(row);
  const tags = relations.get(match.rel);
  if (
    !tags ||
    tags.mode !== match.mode ||
    tags.clue !== tagOf(match.c) ||
    tags.answer !== tagOf(match.p)
  ) {
    throw new RangeError('Incorrect relation or tags');
  }
  return match;
}

function introduced(match: Match, level: LevelRow, pos: number) {
  return pos < level.fresh ? match.level === level.n : match.level > 0 && match.level < level.n;
}

function references(level: LevelRow, bank: ReadonlyMap<string, Match>, problems: string[]) {
  const tags = new Set<string>();
  const prefix = 'level ' + String(level.id) + ' ';
  level.ids.forEach((id, i) => {
    const m = bank.get(id);
    const pair = level.pairs[i];
    if (!m || !pair || m.mode !== level.mode || m.c !== pair[0] || m.p !== pair[1]) {
      problems.push(prefix + 'missing or mismatched pair ' + id);
      return;
    }
    tags.add(m.rel);
    if (!introduced(m, level, i)) {
      problems.push(prefix + 'incorrect introduction for ' + id);
    }
  });
  if ([...tags].sort().join('+') !== level.rel) problems.push(prefix + 'incorrect relation list');
}

function countMatches(matches: readonly Match[], problems: string[]) {
  const counts = new Map<string, number>();
  for (const { mode, rel } of matches) {
    for (const code of [mode, rel]) counts.set(code, (counts.get(code) ?? 0) + 1);
  }
  const expected = new Map([
    ['B', 12581],
    ['C', 5172],
    ['P', 5331],
  ]);
  for (const [code, row] of relations) expected.set(code, row.count);
  for (const [code, total] of expected) {
    if (counts.get(code) !== total) problems.push(code + ' count should be ' + String(total));
  }
  return counts;
}

function indexMatches(matches: readonly Match[], problems: string[]) {
  const index = new Map<string, Match>();
  for (const match of matches) {
    const { mode, id } = match;
    if (!/^[BCP]-(?!00000)\d{5}$/u.test(id) || id[0] !== mode)
      problems.push('invalid match ID ' + id);
    if (index.has(id)) problems.push('duplicate match ID ' + id);
    else index.set(id, match);
  }
  return index;
}

function checkPairs(matches: readonly Match[], problems: string[]) {
  const owners = new Map<string, string>();
  for (const match of matches) {
    const pair = JSON.stringify([match.c, match.p]);
    const prior = owners.get(pair);
    if (prior) problems.push('duplicate pair ' + prior + ' ' + match.id);
    else owners.set(pair, match.id);
  }
  return matches.length - owners.size;
}

function checkCase(matches: readonly Match[], problems: string[]) {
  const first = new Map<string, string>();
  const twins = new Set<string>();
  for (const { c, p } of matches) {
    for (const key of [c, p]) {
      const folded = key.toLowerCase();
      const original = first.get(folded);
      if (original === undefined) first.set(folded, key);
      else if (original !== key) twins.add('case twin ' + original + ' / ' + key);
    }
  }
  for (const message of twins) problems.push(message);
  return twins.size;
}

export function audit(source: unknown, deals: unknown) {
  const problems: string[] = [];
  const matches = readRows('match', source, typedMatch, problems);
  const levels = readRows('level', deals, parseLevel, problems);
  const bank = indexMatches(matches, problems);
  const seen = new Set<number>();
  for (const board of levels) {
    if (seen.has(board.id)) problems.push('duplicate level ID ' + String(board.id));
    seen.add(board.id);
    references(board, bank, problems);
  }
  if (seen.size !== 3000) problems.push('Expected 3000 different levels');
  const duplicateIds = matches.length - bank.size + levels.length - seen.size;
  const counts = countMatches(matches, problems);
  const duplicatePairs = checkPairs(matches, problems);
  const caseTwins = checkCase(matches, problems);
  return { matches, levels, problems, counts, duplicateIds, duplicatePairs, caseTwins };
}

function readInput(path: string): unknown {
  const bytes = readFileSync(path);
  if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf)
    throw new RangeError(path + ' has a byte-order mark');
  let content: string;
  try {
    content = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    throw new RangeError(path + ' is not valid UTF-8');
  }
  return JSON.parse(content);
}

export function readDirectory(folder: string) {
  return audit(readInput(join(folder, 'matches.json')), readInput(join(folder, 'levels.json')));
}

if (import.meta.main) {
  const result = readDirectory(process.argv[2] ?? 'data');
  console.log('Both files use UTF-8 without a byte-order mark');
  for (const mode of ['B', 'C', 'P']) {
    console.log(mode, result.counts.get(mode) ?? 0);
    for (const [code, row] of relations)
      if (row.mode === mode) console.log(code, row.label, result.counts.get(code) ?? 0);
  }
  console.log(result.duplicateIds, 'duplicate ids');
  console.log(result.duplicatePairs, 'duplicate pairs');
  console.log(result.caseTwins, 'case twins');
  for (const problem of result.problems) console.error(problem);
  const { matches, levels, problems } = result;
  console.log(matches.length, 'matches', levels.length, 'levels', problems.length, 'problems');
  if (result.problems.length) process.exitCode = 1;
}
