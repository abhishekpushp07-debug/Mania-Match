import test from 'node:test';
import assert from 'node:assert/strict';
import { RADII, createPit, drop, predict, stepPit } from './pit.mjs';

const tick = 1 / 120;
const piece = (x, y, tier, kind = 'ball') => ({ x, y, tier, kind });

test('the guide expands each obstacle by the incoming radius and respects the glass', () => {
  assert.deepEqual(RADII, [21, 25, 30, 36, 43, 51, 60]);
  const pit = createPit([piece(210, 664, 1)]);
  const original = structuredClone(pit);
  assert.deepEqual(predict(pit, 237.6, 0), { x: 237.6, y: 627.2 });
  assert.deepEqual(predict(pit, 256.01, 0), { x: 256.01, y: 668 });
  assert.deepEqual(predict(pit, -8, 6), { x: 89, y: 629 });
  assert.deepEqual(predict(pit, 420, 6), { x: 331, y: 629 });
  assert.deepEqual(pit, original);
  const ball = drop(pit, -8, 6, 'ball');
  assert.deepEqual([ball.x, ball.y], [89, 221]);
  assert.deepEqual(predict(pit, -8, 6), { x: 89, y: 221 });
});

test('balls spin in flight, balloons travel more slowly, and neither trips the line', () => {
  const arrivals = [];
  for (const kind of ['ball', 'balloon']) {
    const pit = createPit();
    const b = drop(pit, 210, 0, kind);
    for (let i = 1; i <= 120; i++) {
      const events = stepPit(pit, tick);
      assert.equal(pit.danger, 0);
      if (!events.length) continue;
      const [e] = events;
      assert.deepEqual([e.type, e.id, e.y], ['impact', b.id, 689]);
      assert.ok(e.speed > 1000);
      assert.ok(b.angle !== 0 && b.vy < 0 && -b.vy < e.speed * 0.3);
      arrivals.push(i * tick);
      break;
    }
    stepPit(pit, 4);
    assert.equal(b.y, 668);
    assert.ok(Math.abs(b.vx) < 0.02 && Math.abs(b.spin) < 0.002);
    assert.deepEqual(stepPit(pit, 2), []);
  }
  assert.ok(arrivals[0] > 0.55 && arrivals[0] < 0.65);
  assert.ok(arrivals[1] > arrivals[0] && arrivals[1] < 0.75);
});

test('an off-center strike sends unlike pieces rolling apart', () => {
  const pit = createPit([piece(210, 664, 1)]);
  const incoming = drop(pit, 237.6, 0, 'ball');
  const events = stepPit(pit, 1);
  assert.ok(events.every(e => e.type === 'impact' && e.speed > 190));
  assert.equal(events[0].id, incoming.id);
  assert.ok(incoming.x > 270 && pit.bodies[0].x < 200);
  assert.ok(Math.abs(pit.bodies[0].angle) > 0.1);
});

test('a swept touch between ticks merges a match and deflects a different color', () => {
  function graze(x, tier) {
    const pit = createPit([piece(210, 600, tier), piece(x, 593.75, 0)]);
    pit.bodies[1].vy = 1500;
    const events = stepPit(pit, tick);
    return { events, bodies: pit.bodies };
  }
  assert.equal(graze(251.999, 0).events[0].type, 'merge');
  assert.equal(graze(252.01, 0).bodies.length, 2);
  assert.ok(graze(255.99, 1).bodies[1].vx > 0);
  assert.equal(graze(256.01, 1).bodies[1].vx, 0);
});

test('all non-gold pairs promote on contact regardless of ball or balloon', () => {
  for (let tier = 0; tier < 6; tier++) {
    const r = RADII[tier];
    for (const a of ['ball', 'balloon']) for (const b of ['ball', 'balloon']) {
      const pit = createPit([piece(210 - r, 500, tier, a), piece(210 + r, 500, tier, b)]);
      const events = stepPit(pit, tick);
      assert.equal(events.length, 1);
      const [e] = events;
      assert.deepEqual([e.type, e.x, e.tier], ['merge', 210, tier + 1]);
      assert.deepEqual(e.inputs.map(v => [v.id, v.x, v.kind]), [[1, 210 - r, a], [2, 210 + r, b]]);
      assert.equal(pit.bodies.length, 1);
      const [result] = pit.bodies;
      assert.equal(result.id, e.outputId);
      assert.equal(result.r, RADII[tier + 1]);
      assert.equal(result.kind, (tier + 1) % 2 ? 'balloon' : 'ball');
    }
  }
});

test('a three-way touch only consumes each input once and can chain immediately', () => {
  const pit = createPit([148, 190, 232].map(x => piece(x, 668, 0)));
  assert.equal(stepPit(pit, tick).length, 1);
  assert.deepEqual(pit.bodies.map(b => b.tier).sort(), [0, 1]);
  const chain = createPit([piece(189, 664, 0), piece(231, 664, 0), piece(210, 614, 1)]);
  const events = stepPit(chain, tick);
  assert.deepEqual(events.map(e => e.tier), [1, 2]);
  assert.ok(events[1].inputs.some(b => b.id === events[0].outputId));
  assert.deepEqual(chain.bodies.map(b => b.tier), [2]);
});

test('two gold pieces burst without consuming a bystander', () => {
  const pit = createPit([piece(149, 629, 6), piece(269, 629, 6), piece(365, 668, 0)]);
  const events = stepPit(pit, tick);
  assert.deepEqual(events.map(e => [e.type, e.tier, e.outputId]), [['burst', 6, null]]);
  assert.deepEqual(events[0].inputs.map(b => b.id), [1, 2]);
  assert.deepEqual(pit.bodies.map(b => b.id), [3]);
});

function tower() {
  return createPit([629, 518, 424, 345].map((y, i) => piece(210, y, 6 - i)));
}

test('a supported pile crossing the line by one pixel loses after 1.7 seconds', () => {
  const pit = tower();
  stepPit(pit, 203 * tick);
  assert.equal(pit.danger, 203 / 204);
  assert.equal(pit.lost, false);
  stepPit(pit, tick);
  assert.equal(pit.danger, 1);
  assert.equal(pit.lost, true);
  const frozen = structuredClone(pit);
  assert.equal(drop(pit, 200, 0, 'ball'), null);
  assert.deepEqual(stepPit(pit, 5), []);
  assert.deepEqual(pit, frozen);
});

test('a last-second matching drop resets the warning and clears a whole tower', () => {
  const pit = tower();
  stepPit(pit, 1.3);
  assert.ok(pit.danger > 0.75);
  drop(pit, 210, 3, 'ball');
  const events = stepPit(pit, 2);
  assert.deepEqual(events.map(e => [e.type, e.tier]), [
    ['merge', 4], ['merge', 5], ['merge', 6], ['burst', 6],
  ]);
  assert.equal(pit.bodies.length, 0);
  assert.equal(pit.danger, 0);
  assert.equal(pit.lost, false);
});

test('a clone including a fractional tick replays identically across frame rates', () => {
  const initial = createPit();
  drop(initial, 120, 0, 'balloon');
  stepPit(initial, 1 / 240);
  function replay(frames) {
    const pit = structuredClone(initial);
    const events = [];
    for (let i = 0; i < 24; ++i) {
      drop(pit, 60 + (i * 137) % 300, i % 3, i % 2 ? 'ball' : 'balloon');
      for (const dt of frames) events.push(...stepPit(pit, dt));
    }
    return { pit, events };
  }
  const baseline = replay([0.45]);
  assert.deepEqual(replay(Array(27).fill(1 / 60)), baseline);
  assert.deepEqual(replay([0.009, 0.079, 0.311, 0.051]), baseline);
});

test('a long frame and common high refresh rates produce the same contacts', () => {
  function fall(fps) {
    const pit = createPit([piece(210, 664, 1)]);
    const events = [];
    drop(pit, 235, 0, 'balloon');
    for (let i = 0; i < 2 * fps; ++i) events.push(...stepPit(pit, 1 / fps));
    return { pit, events };
  }
  const baseline = fall(1);
  for (const fps of [30, 60, 90, 120, 144, 165]) assert.deepEqual(fall(fps), baseline);
});

test('neither an airborne pair nor a cleared bin retains a warning', () => {
  const pit = tower();
  stepPit(pit, 0.5);
  assert.ok(pit.danger > 0);
  pit.bodies.splice(0, 2);
  for (const b of pit.bodies) b.y -= 130;
  for (let i = 0; i < 35; ++i) {
    stepPit(pit, tick);
    assert.equal(pit.danger, 0);
  }
  const empty = tower();
  stepPit(empty, 0.5);
  empty.bodies.length = 0;
  stepPit(empty, 1);
  assert.equal(empty.danger, 0);
});

test('rapid drops preserve piece value and crowded piles stop sliding and spinning', () => {
  const pit = createPit();
  let state = 1, value = 0;
  function random() {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  }
  for (let i = 0; i < 56; i++) {
    const b = drop(pit, 50 + 320 * random(), Math.floor(random() * 4), random() < 0.5 ? 'ball' : 'balloon');
    value += 2 ** b.tier;
    for (const e of stepPit(pit, 0.45)) if (e.type === 'burst') value -= 128;
    assert.equal(pit.bodies.reduce((n, b) => n + 2 ** b.tier, 0), value);
    for (const v of pit.bodies) {
      assert.ok(Number.isFinite(v.x + v.y + v.vx + v.vy + v.angle));
      assert.ok(v.x - v.r >= 29 && v.x + v.r <= 391 && v.y + v.r <= 689);
    }
  }
  stepPit(pit, 5);
  assert.equal(pit.lost, false);
  assert.ok(pit.bodies.length >= 10);
  const settled = structuredClone(pit.bodies);
  assert.deepEqual(stepPit(pit, 2), []);
  for (const [i, b] of pit.bodies.entries()) {
    assert.ok(Math.hypot(b.x - settled[i].x, b.y - settled[i].y) < 0.01);
    assert.ok(Math.abs(b.angle - settled[i].angle) < 0.01);
    for (const a of pit.bodies.slice(0, i)) {
      assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= a.r + b.r - 0.5);
    }
  }
});
