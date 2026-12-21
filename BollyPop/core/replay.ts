/** Win messages sent by the browser and replayed by the results service. */
export type ColourMove =
  | readonly [from: number, to: number]
  | 'left'
  | 'right'
  | 'up'
  | 'down'
  | 'power';

export type ColourRound = {
  readonly seed: number;
  readonly moves: readonly ColourMove[];
} & (
  | { readonly version: 1; readonly legacyTurns?: never }
  | { readonly version: 2; readonly legacyTurns?: number }
  | { readonly version: 3 | 4; readonly legacyTurns?: never }
);

export type ColourResult = ColourRound & {
  readonly player: string;
  readonly mode: `match:${'bollywood' | 'politics' | 'cricket'}`;
  readonly number: number;
};
