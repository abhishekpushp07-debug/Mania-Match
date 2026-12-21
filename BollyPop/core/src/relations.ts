import type { Mode } from './types.ts';

type Relation = Readonly<{
  mode: Mode;
  clue: string;
  answer: string;
  label: string;
  count: number;
}>;

// Published names and totals from the Build Book appendix, pages 1139 and 1140.
const table: readonly [string, Mode, string, string, string, number][] = [
  ['B1', 'B', 'm', 'a', 'Film > Star', 3159],
  ['B2', 'B', 'm', 'd', 'Film > Director', 714],
  ['B3', 'B', 'm', 'c', 'Film > Music director', 635],
  ['B4', 'B', 'm', 'y', 'Film > Year', 714],
  ['B5', 'B', 'g', 'm', 'Song > Film', 1866],
  ['B6', 'B', 'g', 's', 'Song > Singer', 3050],
  ['B7', 'B', 'g', 'c', 'Song > Music director', 1695],
  ['B8', 'B', 'q', 'm', 'Dialogue > Film', 79],
  ['B9', 'B', 'q', 'a', 'Dialogue > Star', 79],
  ['B10', 'B', 'r', 'm', 'Character > Film', 295],
  ['B11', 'B', 'r', 'a', 'Character > Star', 295],
  ['C1', 'C', 'p', 't', 'Player > State team', 557],
  ['C2', 'C', 'p', 'o', 'Player > Role', 1359],
  ['C3', 'C', 'p', 'i', 'Player > IPL team', 1543],
  ['C4', 'C', 'n', 'p', 'Nickname > Player', 72],
  ['C5', 'C', 'f', 'p', 'Feat > Player', 169],
  ['C6', 'C', 'e', 'p', 'Moment > Hero', 79],
  ['C7', 'C', 'e', 'y', 'Event > Year', 410],
  ['C8', 'C', 'e', 'v', 'Event > Venue', 121],
  ['C9', 'C', 'e', 'w', 'Season > Winner', 265],
  ['C10', 'C', 'v', 'k', 'Ground > City', 54],
  ['C11', 'C', 'u', 'p', 'Number > Player', 66],
  ['C12', 'C', 'x', 'z', 'Cricket fact > Answer', 477],
  ['P1', 'P', 'q', 'l', 'Statement > Person', 135],
  ['P2', 'P', 'n', 'l', 'Title > Person', 143],
  ['P3', 'P', 'b', 'l', 'Work > Author', 265],
  ['P4', 'P', 'h', 'l', 'Organisation > Founder', 148],
  ['P5', 'P', 'e', 'y', 'Event > Year', 778],
  ['P6', 'P', 'e', 'l', 'Event > Leader', 328],
  ['P7', 'P', 'x', 'k', 'Thing > Place', 956],
  ['P8', 'P', 'l', 't', 'Leader > State', 647],
  ['P9', 'P', 'l', 'j', 'Leader > Party', 1431],
  ['P10', 'P', 'f', 'l', 'Office or first > Person', 194],
  ['P11', 'P', 'j', 'z', 'Party > Symbol', 47],
  ['P12', 'P', 'x', 'z', 'Civics > Answer', 259],
];

export const relations: ReadonlyMap<string, Relation> = new Map(
  table.map(([code, mode, clue, answer, label, count]) => [
    code,
    { mode, clue, answer, label, count },
  ]),
);
