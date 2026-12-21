import { BONUS_POSITION } from './engine.mjs';

const WIDTH = 5;

// Card IDs belong to the replay. Only the grid slots move. Keeping the empty
// buttons at the top preserves the board's size and every finger hit area.
export function slotsFor(cards) {
  const slots = [];
  slots[BONUS_POSITION] = BONUS_POSITION;
  for (let column = 0; column < WIDTH; column++) {
    const positions = [];
    for (let i = column; i < cards.length; i += WIDTH) {
      if (i !== BONUS_POSITION) positions.push(i);
    }
    const empty = positions.filter(i => cards[i].cleared);
    const live = positions.filter(i => !cards[i].cleared);
    [...empty, ...live].forEach((id, offset) => { slots[id] = positions[offset]; });
  }
  return slots;
}

export function playable(cards, id) {
  const card = cards[id];
  return !!card && !card.cleared && card.side !== 'bonus';
}

export function canLink(cards, a, b) {
  return playable(cards, a) && playable(cards, b) && cards[a].side !== cards[b].side;
}

export function hintPair(cards, preferred) {
  const a = playable(cards, preferred) ? preferred : cards.findIndex(card => !card.cleared && card.side === 'left');
  if (a < 0) return null;
  const b = cards.findIndex((card, id) => card.pair === cards[a].pair && canLink(cards, a, id));
  return b < 0 ? null : [a, b];
}

// Read down columns for vertical movement, across rows for horizontal
// movement. Wrap at the edge so every surviving tile stays reachable.
export function nextCard(cards, slots, id, key) {
  const vertical = key === 'ArrowUp' || key === 'ArrowDown';
  const direction = key === 'ArrowRight' || key === 'ArrowDown' ? 1 : -1;
  const transpose = slot => vertical ? slot % WIDTH * WIDTH + Math.floor(slot / WIDTH) : slot;
  let cursor = transpose(slots[id]);
  for (let step = 1; step < cards.length; step++) {
    cursor = (cursor + direction + cards.length) % cards.length;
    const candidate = slots.indexOf(transpose(cursor));
    if (playable(cards, candidate)) return candidate;
  }
  return id;
}
