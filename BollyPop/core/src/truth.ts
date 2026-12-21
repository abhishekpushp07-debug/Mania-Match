import type { Match } from './data.ts';

function add(index: Map<string, string[]>, key: string, value: string) {
  const entries = index.get(key);
  if (entries) entries.push(value);
  else index.set(key, [value]);
}

export function buildTruth(matches: readonly Pick<Match, 'c' | 'p'>[]) {
  const pairs = new Set<string>();
  const answers = new Map<string, string[]>();
  const clues = new Map<string, string[]>();
  for (const { c, p } of matches) {
    if (c.includes('|') || p.includes('|')) throw new RangeError('Unexpected pair separator');
    const key = c + '|' + p;
    if (pairs.has(key)) continue;
    pairs.add(key);
    add(answers, c, p);
    add(clues, p, c);
  }
  return {
    size: pairs.size,
    cluesOf: (answer: string) => clues.get(answer)?.slice() ?? [],
    answersOf: (clue: string) => answers.get(clue)?.slice() ?? [],
    fits: (clue: string, answer: string) => answers.get(clue)?.includes(answer) ?? false,
  };
}
