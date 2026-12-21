import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const tool = fileURLToPath(new URL('../tools/sessions.mjs', import.meta.url));

test('local session run keeps all players, checks each HTTP response and reopens the database', () => {
  const size = 137;
  const run = spawnSync(process.execPath, [tool, '--players', String(size)], {
    encoding: 'utf8', timeout: 30_000,
  });
  assert.equal(run.status, 0, run.stderr);
  const report = JSON.parse(run.stdout);
  assert.equal(report.initial.active, size);
  assert.equal(report.initial.wins, 0);
  assert.equal(report.sweeps.length, 12);
  assert.deepEqual(report.final, {
    active: size, distinctPlayers: size, moves: 12 * size, wins: size, levels: size,
  });
  assert.equal(report.transport.posted, size);
  assert.equal(report.transport.errors, 0);
  assert.ok(report.transport.maxInFlight > 1 && report.transport.maxInFlight <= 64);
  assert.deepEqual(report.stored, {
    rows: size, players: size, levels: size, score: size * 1200, stars: 3 * size,
  });
});

test('session runner rejects an invalid population, duration or external destination', () => {
  for (const args of [['--players=0'], ['--players=1000001'], ['--seconds=-1'], ['--url=https://example.invalid']]) {
    const child = spawnSync(process.execPath, [tool, ...args], { encoding: 'utf8', timeout: 5_000 });
    assert.equal(child.status, 1);
    assert.match(child.stderr, /Use --players|Use --seconds|Unknown option/);
    assert.equal(child.stdout, '');
  }
});
