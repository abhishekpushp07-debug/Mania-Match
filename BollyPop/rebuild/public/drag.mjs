import { playMatch, slideTarget } from './match-engine.mjs';

// Measure in pitches, so the same gesture works on tablets and phones.
// Anchor the axis with hysteresis and keep a drag on a piece local even
// when the user makes a fast flick. Only open water moves the whole board.
export function horizontalDrag({ x, y, axis }) {
  const dx = Math.abs(x), dy = Math.abs(y);
  return axis === 'x' ? dx * 1.18 >= dy : axis === 'y' ? dx > dy * 1.18 : dx >= dy;
}

export function dragAction(input) {
  const { index, x, y, filled } = input;
  const horizontal = horizontalDrag(input);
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

// The release target rounds to a cell. The finger can be anywhere in
// the open lane, including short of the release threshold or between cells.
export function dragSpan(state, index, horizontal, sign) {
  const step = horizontal ? 1 : 5;
  const seat = horizontal ? index % 5 : Math.floor(index / 5);
  const edge = index + step * (sign > 0 ? 4 - seat : -seat);
  const stop = slideTarget(state, index, edge);
  return stop < 0 ? 0 : Math.abs(stop - index) / step;
}

export function dragOffset(delta, span) {
  const excess = Math.abs(delta) - span;
  if (excess <= 0) return delta;
  // Continuous, gently increasing resistance at a wall or first contact.
  return Math.sign(delta) * (span + .1 * excess / (.1 + excess));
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
