import { playMatch, slideTarget } from './match-engine.mjs';

// Measure in pitches, so the same gesture works on tablets and phones.
// Anchor the axis with hysteresis and keep a drag on a piece local even
// when the user makes a fast flick. Only open water moves the whole board.
export function dragAction({ index, x, y, filled, axis }) {
  const dx = Math.abs(x), dy = Math.abs(y);
  const horizontal = axis === 'x' ? dx * 1.18 >= dy : axis === 'y' ? dx > dy * 1.18 : dx >= dy;
  const delta = horizontal ? x : y;
  const length = Math.abs(delta);
  if (!filled) {
    if (length < .8) return null;
    return { direction: horizontal ? (x < 0 ? 'left' : 'right') : (y < 0 ? 'up' : 'down') };
  }
  if (length < .32) return null;
  const seat = horizontal ? index % 5 : Math.floor(index / 5);
  const count = Math.min(delta > 0 ? 4 - seat : seat, Math.max(1, Math.round(length)));
  if (!count) return null;
  return { a: index, b: index + Math.sign(delta) * count * (horizontal ? 1 : 5) };
}

export function runAction(start, action) {
  let target = action;
  if (Number.isInteger(action.a)) {
    const b = slideTarget(start, action.a, action.b);
    if (b < 0) return { state: start, moves: [], events: [] };
    target = { a: action.a, b };
  }
  const turn = playMatch(start, target);
  const move = target.power ? 'power' : (target.direction ?? [target.a, target.b]);
  return { ...turn, moves: turn.state === start ? [] : [move] };
}
