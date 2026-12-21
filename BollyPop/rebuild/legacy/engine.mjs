// Shared by the browser and the server. Keep all game decisions reproducible
// from the level and the ordered list of moves.
export const PAIR_COUNT = 12;
export const BONUS_POSITION = 12;
export const STARTING_LIVES = 5;
export const POINTS_PER_MATCH = 100;
const FREE_PAIRS_PER_MISTAKE = 4;
const MODES = ['bollywood', 'cricket', 'history'];

// Fisher-Yates with a local xorshift32 sequence. Each mode/level combination
// has a distinct nonzero seed, independent of other games or Math.random().
function shuffle(cards, seed) {
  let x = Math.imul(seed, 0x9e3779b1);
  for (let i = cards.length - 1; i > 0; i--) {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    const j = Math.floor((x >>> 0) / 0x100000000 * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
}

export function createGame(level) {
  if (!level || !MODES.includes(level.mode)) throw new TypeError('Unknown game mode');
  const { mode, number, pairs } = level;
  if (!Number.isInteger(number) || number < 1 || number > 1000) {
    throw new RangeError('Level number must be an integer from 1 to 1000');
  }
  if (!Array.isArray(pairs) || pairs.length !== PAIR_COUNT) {
    throw new TypeError('A board needs exactly 12 pairs');
  }

  const cards = [];
  const labels = { left: new Set(), right: new Set() };
  for (const [pair, entry] of pairs.entries()) {
    for (const side of ['left', 'right']) {
      const text = entry?.[side];
      if (typeof text !== 'string' || !text.trim()) throw new TypeError('Empty card label');
      const key = text.trim().normalize().toLowerCase();
      if (labels[side].has(key)) throw new TypeError('Duplicate card label on the same side');
      labels[side].add(key);
      cards.push(Object.freeze({ text, pair, side, cleared: false }));
    }
  }
  shuffle(cards, MODES.indexOf(mode) * 1000 + number);
  cards.splice(BONUS_POSITION, 0, Object.freeze({
    text: '★', pair: -1, side: 'bonus', cleared: false,
  }));
  return Object.freeze({
    mode, number, cards: Object.freeze(cards), lives: STARTING_LIVES,
    matchedPairs: 0, freePairs: 0, score: 0, stars: 0, status: 'playing', lastMove: null,
  });
}

function checkPosition(cards, index) {
  if (!Number.isInteger(index) || index < 0 || index >= cards.length) {
    throw new RangeError('Invalid card position');
  }
  if (index === BONUS_POSITION) throw new RangeError('The bonus is collected automatically');
  if (cards[index].cleared) throw new RangeError('That card is already cleared');
}

// Preserve the order for the UI. Touches first, then their partners, then
// complete pairs in board order. Near the end there may be fewer than eight.
function mistakePositions(cards, a, b) {
  const positions = [a, b];
  function addPartner(index) {
    positions.push(cards.findIndex((card, i) => i !== index && card.pair === cards[index].pair));
  }
  addPartner(a);
  addPartner(b);
  for (let i = 0; i < cards.length && positions.length < FREE_PAIRS_PER_MISTAKE * 2; i++) {
    if (i === BONUS_POSITION || cards[i].cleared || positions.includes(i)) continue;
    positions.push(i);
    addPartner(i);
  }
  return positions;
}

/** Play one link between two different, uncleared, zero-based board positions. */
export function play(state, a, b) {
  if (state.status !== 'playing') throw new RangeError('The game is over');
  checkPosition(state.cards, a);
  checkPosition(state.cards, b);
  if (a === b) throw new RangeError('Select two different cards');

  const matched = state.cards[a].pair === state.cards[b].pair;
  const cleared = matched ? [a, b] : mistakePositions(state.cards, a, b);
  const lives = state.lives - (matched ? 0 : 1);
  const matchedPairs = state.matchedPairs + (matched ? 1 : 0);
  const freePairs = state.freePairs + (matched ? 0 : cleared.length / 2);
  const complete = matchedPairs + freePairs === PAIR_COUNT;
  const status = lives === 0 ? 'lost' : complete ? 'won' : 'playing';
  let stars = 0;
  if (status === 'won') {
    cleared.push(BONUS_POSITION);
    stars = lives === STARTING_LIVES ? 3 : lives === STARTING_LIVES - 1 ? 2 : 1;
  }
  const cards = state.cards.map((card, i) =>
    cleared.includes(i) ? Object.freeze({ ...card, cleared: true }) : card);
  return Object.freeze({
    ...state, cards: Object.freeze(cards), lives, matchedPairs, freePairs,
    score: matchedPairs * POINTS_PER_MATCH, stars, status,
    lastMove: Object.freeze({ a, b, matched, cleared: Object.freeze(cleared) }),
  });
}

/** Recompute all outcomes from the level. A valid prefix can still be playing. */
export function replay(level, moves) {
  if (!Array.isArray(moves) || moves.length > PAIR_COUNT) {
    throw new TypeError('Expected a list of at most 12 moves');
  }
  let state = createGame(level);
  for (const move of moves) {
    if (!Array.isArray(move) || move.length !== 2) {
      throw new TypeError('Each move must contain two card positions');
    }
    state = play(state, move[0], move[1]);
  }
  return state;
}
