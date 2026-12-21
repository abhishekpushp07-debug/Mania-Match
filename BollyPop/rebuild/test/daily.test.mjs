import test from 'node:test';
import assert from 'node:assert/strict';
import { dailyGoal, dayNumber, seconds } from '../public/daily.mjs';

test('Only distinct wins count, streaks increment once and reset after missed days', () => {
  let progress = dailyGoal(null, 200);
  const daily = day => {
    for (const key of ['bollywood:2','cricket:5','cricket:5','politics:51','politics:45']) {
      progress = dailyGoal(progress, day, key);
    }
  };
  daily(200);
  assert.deepEqual(progress.boards, ['bollywood:2','cricket:5','politics:51']);
  assert.equal(progress.streak, 1);
  daily(200);
  daily(201);
  assert.equal(progress.streak, 2);
  assert.equal(dailyGoal(progress,202).streak, 2);
  progress = dailyGoal(progress,202,'politics:51');
  daily(203);
  assert.equal(progress.streak, 1);
  daily(210);
  assert.equal(progress.streak, 1);
});

test('Local midnight rolls over the daily goal, record display never rounds up', () => {
  assert.equal(dayNumber(new Date(2026,0,1,0,0)) - dayNumber(new Date(2025,11,31,23,59)), 1);
  assert.equal(seconds(11999), '11.9s');
  assert.deepEqual(dailyGoal({day:2, boards:['invalid'], streak:-10}, 2), {day:2,boards:[],streak:0});
});
