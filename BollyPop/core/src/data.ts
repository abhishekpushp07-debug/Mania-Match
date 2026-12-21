import type { Level, Mode } from './types.ts';

export type Match = Readonly<{
  id: string;
  mode: Mode;
  rel: string;
  c: string;
  p: string;
  d: number;
  src: string;
  level: number;
}>;

function integer(n: unknown, min: number, max: number): n is number {
  return typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max;
}

function text(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.trim() === value;
}

function key(value: unknown): value is string {
  return text(value) && /^[a-z]:\S/u.test(value);
}

function record(row: unknown): row is Record<string, unknown> {
  return typeof row === 'object' && row !== null && !Array.isArray(row);
}

function common(row: unknown): row is Record<string, unknown> & Pick<Match, 'mode' | 'rel' | 'd'> {
  return (
    record(row) &&
    (row.mode === 'B' || row.mode === 'C' || row.mode === 'P') &&
    text(row.rel) &&
    typeof row.d === 'number' &&
    Number.isFinite(row.d) &&
    row.d >= 0
  );
}

export function parseMatch(row: unknown): Match {
  if (
    !common(row) ||
    !text(row.id) ||
    !key(row.c) ||
    !key(row.p) ||
    !text(row.src) ||
    !integer(row.level, 0, 1000)
  ) {
    throw new RangeError('Invalid match row');
  }
  const { id, mode, rel, c, p, d, src, level } = row;
  return { id, mode, rel, c, p, d, src, level };
}

export type LevelRow = Level &
  Readonly<{
    n: number;
    fresh: number;
    tiles: number;
    d: number;
    ids: readonly string[];
    chains: number;
  }>;

function pair(value: unknown): value is Level['pairs'][number] {
  return (
    Array.isArray(value) &&
    value.length === 2 &&
    key(value[0]) &&
    key(value[1]) &&
    value[0] !== value[1]
  );
}

function pairs(value: unknown): value is Level['pairs'] {
  return Array.isArray(value) && value.length > 0 && value.every(pair);
}

function names(value: unknown, length: number): value is string[] {
  return Array.isArray(value) && value.length === length && value.every(text);
}

function settings(
  row: unknown,
): row is Record<string, unknown> & Omit<Level, 'pairs'> & Pick<LevelRow, 'n' | 'd'> {
  return (
    common(row) &&
    integer(row.n, 1, 1000) &&
    row.id === 'BCP'.indexOf(row.mode) * 1000 + row.n &&
    row.rows === 5 &&
    row.cols === 5 &&
    row.strikes === 5 &&
    integer(row.moves, 0, Number.MAX_SAFE_INTEGER)
  );
}

export function parseLevel(row: unknown): LevelRow {
  if (
    !settings(row) ||
    !pairs(row.pairs) ||
    !names(row.ids, row.pairs.length) ||
    !integer(row.fresh, 1, row.pairs.length) ||
    row.tiles !== new Set(row.pairs.flat()).size ||
    !integer(row.chains, 0, row.pairs.length)
  ) {
    throw new RangeError('Invalid level row');
  }
  const { id, mode, rel, cols, rows, moves, strikes } = row;
  const { pairs: links, n, fresh, tiles, d, ids, chains } = row;
  const level = { id, mode, rel, cols, rows, moves, strikes, pairs: links };
  return { ...level, n, fresh, tiles, d, ids, chains };
}
