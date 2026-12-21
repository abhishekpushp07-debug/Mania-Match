import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const env = { ...process.env, NO_COLOR: '1' };
delete env.NODE_TEST_CONTEXT;

test('the core workspace runs tests and prints key module line coverage', () => {
  const run = spawnSync('npm', ['test', '-w', 'core'], { env, encoding: 'utf8', timeout: 8000 });
  assert.equal(run.status, 0, run.stderr || run.stdout);
  assert.match(run.stdout, /tests [1-9]\d*/);
  assert.match(run.stdout, /file\s+\| line %/, 'Missing line coverage table');
  assert.match(run.stdout, /key\.ts\s+\|\s+\d/);
});

function copyCore(t) {
  const root = mkdtempSync(join(tmpdir(), 'mania-core-'));
  t.after(() => rmSync(root, { force: true, recursive: true }));
  cpSync('core', join(root, 'core'), { recursive: true });
  cpSync('data/matches.json', join(root, 'data/matches.json'));
  return join(root, 'core');
}

test('saving a test reruns the core suite', async t => {
  const cwd = copyCore(t);
  const child = spawn('npm', ['run', 'test:watch'], { cwd, env, detached: true });
  const stop = () => { if (child.exitCode === null && !child.signalCode) process.kill(-child.pid, 'SIGTERM'); };
  const deadline = setTimeout(stop, 10000);
  let output = '';
  let changed = false;
  child.stderr.on('data', chunk => { output += chunk; });
  child.stdout.on('data', chunk => {
    output += chunk;
    if (!changed && output.includes('Two tiles for the same movie')) {
      changed = true;
      writeFileSync(join(cwd, 'test/smoke.test.ts'),
        "import { test } from 'node:test'; void test('Saved change detected', () => {});\n");
    }
    if (output.includes('Saved change detected')) stop();
  });
  await once(child, 'close');
  clearTimeout(deadline);
  assert.match(output, /Saved change detected/, 'Core must rerun on save. ' + output);
});

test('a copy stripped of its tests falls below the line coverage floor', t => {
  const cwd = copyCore(t);
  rmSync(join(cwd, 'test'), { recursive: true });
  const run = spawnSync('npm', ['test'], { cwd, env, encoding: 'utf8', timeout: 8000 });
  assert.equal(run.status, 1, 'Deleting the only test still passes');
  assert.match(run.stdout, /line coverage does not meet threshold of 90%/);
});

test('the core run prints its elapsed time within five seconds', () => {
  const run = spawnSync(process.execPath, ['tools/test-time.mjs'], { env, encoding: 'utf8', timeout: 8000 });
  assert.equal(run.status, 0, 'Missing or failed five-second budget. ' + run.stderr);
  const elapsed = run.stdout.match(/Core tests took ([0-9.]+) ms/);
  assert.ok(elapsed && Number(elapsed[1]) > 0 && Number(elapsed[1]) <= 5000, run.stdout);
  assert.match(run.stdout, /Two tiles for the same movie/);
});
