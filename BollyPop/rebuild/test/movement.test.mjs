import assert from 'node:assert/strict';
import test from 'node:test';
import { BONUS_POSITION, createGame, play, replay } from '../legacy/engine.mjs';
import { canLink, hintPair, nextCard, playable, slotsFor } from '../legacy/movement.mjs';

const level = {
  mode: 'bollywood',
  number: 1,
  pairs: Array.from({ length: 12 }, (_, i) => ({ left: 'Clue ' + i, right: 'Answer ' + i })),
};

test('gravity keeps each ID in its column, packs from the bottom and skips the star', () => {
  const { cards } = createGame(level);
  assert.deepEqual(slotsFor(cards), cards.map((_, id) => id));
  const cleared = [6, 17, 21, 22];
  const slots = slotsFor(cards.map((card, id) => ({ ...card, cleared: cleared.includes(id) })));
  assert.deepEqual(slots.toSorted((a, b) => a - b), cards.map((_, id) => id));
  assert.equal(slots[BONUS_POSITION], BONUS_POSITION);
  assert.deepEqual([1, 11, 16].map(id => slots[id]), [11, 16, 21]);
  assert.deepEqual([2, 7].map(id => slots[id]), [17, 22]);
  assert.deepEqual(cleared.map(id => slots[id]), [1, 2, 6, 7]);
});

test('arrows follow the visible slots and skip the star, empty rows and gaps', () => {
  const cards = createGame(level).cards.map((card, id) => ({ ...card, cleared: [6, 17, 21].includes(id) }));
  const slots = slotsFor(cards);
  assert.equal(nextCard(cards, slots, 10, 'ArrowRight'), 1);  // slot 11
  assert.equal(nextCard(cards, slots, 1, 'ArrowRight'), 13);  // over star
  assert.equal(nextCard(cards, slots, 13, 'ArrowLeft'), 1);
  assert.equal(nextCard(cards, slots, 1, 'ArrowDown'), 11);   // slot 16
  assert.equal(nextCard(cards, slots, 7, 'ArrowUp'), 2);      // over star
  assert.equal(nextCard(cards, slots, 24, 'ArrowRight'), 0);
  assert.equal(nextCard(cards, slots, 0, 'ArrowLeft'), 24);
});

test('only live opposite sides can be dropped together, in either order', () => {
  const initial = createGame(level);
  const { cards } = initial;
  const [a, b] = hintPair(cards);
  const other = cards.findIndex((card, id) => card.side === 'left' && id !== a);
  assert.ok(canLink(cards, a, b));
  assert.ok(canLink(cards, b, a));
  assert.ok(canLink(cards, b, other)); // incorrect answer counts as a move
  for (const id of [null, undefined, -1, 25, BONUS_POSITION, a, other]) {
    assert.equal(canLink(cards, a, id), false);
  }
  const next = play(initial, a, b);
  assert.equal(canLink(next.cards, other, b), false);
  assert.equal(playable(next.cards, a), false);
});

test('hints follow the selection, survive misses and replay using only the original IDs', () => {
  for (const mode of ['bollywood', 'history', 'cricket']) {
    const fixture = { ...level, mode };
    let state = createGame(fixture);
    const moves = [];
    while (state.status === 'playing') {
      const { cards } = state;
      const [a, b] = hintPair(cards);
      assert.deepEqual(hintPair(cards, b), [b, a]);
      assert.deepEqual(hintPair(cards, a), [a, b]);
      assert.equal(cards[a].pair, cards[b].pair);
      const miss = moves.length === 1 && mode === 'history';
      const target = miss ? cards.findIndex((c, id) => id !== b && canLink(cards, a, id)) : b;
      const before = slotsFor(cards);
      moves.push([a, target]);
      state = play(state, a, target);
      const after = slotsFor(state.cards);
      for (const id of cards.keys()) {
        if (playable(state.cards, id)) {
          assert.equal(after[id] % 5, id % 5);
          assert.ok(after[id] >= before[id]);
        }
      }
    }
    assert.equal(hintPair(state.cards), null);
    assert.equal(state.lives, mode === 'history' ? 4 : 5);
    assert.equal(state.score, mode === 'history' ? 800 : 1200);
    assert.deepEqual(replay(fixture, moves), state);
  }
});
