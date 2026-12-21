import test from 'node:test';
import assert from 'node:assert/strict';
import { clockFace, roundClock, timeGrade } from '../public/round-clock.mjs';

test('Only wins within 20 seconds have a time grade, with half-open lower bands', () => {
  for (const [ms, grade] of [
    [0, 'Brilliant'], [11_999.999, 'Brilliant'], [12_000, 'Very good'], [14_999.999, 'Very good'],
    [15_000, 'Good'], [17_999, 'Good'], [18_000, 'Okay'], [20_000, 'Okay'],
    [20_000.1, null], [-1, null], [NaN, null], [undefined, null], [null, null],
  ]) assert.equal(timeGrade(ms), grade, String(ms));
});

test('20 seconds with a final five-second warning, never negative', () => {
  for (const [ms, phase, seconds, delay] of [
    [0, 'main', 20, 1000], [1500, 'main', 19, 500], [14_999, 'main', 6, 1],
    [15_000, 'urgent', 5, 1000], [19_999.45, 'urgent', 1, 1],
    [20_000, 'urgent', 0, 1], [20_001, 'expired', 0, 1],
  ]) {
    const frame = clockFace(ms);
    assert.deepEqual([frame.phase, frame.seconds, frame.delay], [phase, seconds, delay]);
    assert.ok(frame.fraction >= 0 && frame.fraction <= 1);
  }
});

test('Idle before input, pause, resume, restore and a delayed background tick', () => {
  let t = 0;
  const game = roundClock(null, () => t);
  t = 400_000;
  assert.equal(game.elapsed(), null);
  game.start();
  t += 5_220;
  game.start();
  game.pause();
  t += 400_000;
  assert.equal(game.elapsed(), 5_220);
  game.start();
  t += 10_020;
  game.pause();
  const saved = game.elapsed();
  t = 0;
  const restored = roundClock(saved, () => t);
  restored.start();
  t += 4_760;
  assert.equal(restored.elapsed(), 20_000);
  t += 200_000;
  assert.equal(clockFace(restored.elapsed()).phase, 'expired');
});

test('Ending at the accepted move ignores render latency and legacy saves keep an unknown time', () => {
  let t = 0;
  const game = roundClock(11_900, () => t);
  game.start();
  const accepted = game.elapsed();
  t += 800;
  game.pause(accepted);
  assert.equal(timeGrade(game.elapsed()), 'Brilliant');
  for (const invalid of [undefined, '5000', NaN, -4]) assert.equal(roundClock(invalid).elapsed(), null);
});
