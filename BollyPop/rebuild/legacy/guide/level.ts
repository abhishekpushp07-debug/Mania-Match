import type { Level } from './types.js';

// Checks a level file before it ships. Returns a list of problems (empty = good).
export function validateLevel(level: Level, min = 5, max = 20): string[] {
  const bad: string[] = [];
  const n = level.pairs.length;
  if (n < min || n > max) bad.push(`has ${n} matches, wants ${min} to ${max}`);
  if (level.cols < 3 || level.rows < 3) bad.push('board smaller than 3x3');
  if (level.strikes < 1) bad.push('needs at least 1 strike');
  const parent = new Map<string, string>();
  for (const [child, par] of level.pairs) {
    if (parent.has(child)) bad.push(`card has two parents: ${child}`);
    parent.set(child, par);
  }
  for (const [child] of level.pairs) {
    let depth = 1;
    for (let p = parent.get(child); p !== undefined && depth < 9; p = parent.get(p)) depth++;
    if (depth > 3) bad.push(`ladder deeper than 3: ${child}`);
  }
  return bad;
}

// The no-strand rule: inside one level a card may fit ONE answer only.
// "fits" is the full truth table, so a duet never sits next to both its singers.
export function strands(level: Level, fits: (child: string, parent: string) => boolean): string[] {
  const bad: string[] = [];
  const answers = new Set(level.pairs.map((p) => p[1]));
  for (const [child, owner] of level.pairs) {
    for (const a of answers) {
      if (a !== owner && fits(child, a)) bad.push(`${child} fits both ${owner} and ${a}`);
    }
  }
  return bad;
}
