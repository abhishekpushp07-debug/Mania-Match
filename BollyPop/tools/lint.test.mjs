import { before, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { tmpdir } from 'node:os';

const samples = {
  'core/src/clock.ts': 'export const seed = Date.now();',
  'core/src/global-clock.ts': 'export const seed = globalThis.Date.now();',
  'core/chance.ts': 'export const choice = Math.random();',
  'core/test/chance.test.ts': 'export const choice = Math.random();',
  'core/test/sleep.test.ts': 'export const timer = setTimeout(() => 1, 1);',
  'core/test/today.test.ts': 'export const today = Date.now();',
  'core/test/wait.test.ts': "export { setTimeout as wait } from 'node:timers/promises';",
  'core/test/clock.test.ts': 'export const start = globalThis.performance.now();',
  'core/test/dom.test.ts': 'export const host = document.title;',
  'core/test/nested.test.ts': 'export const label = (x: unknown) => (x as any) as string;',
  'app/long.ts': 'export function live() {\n' + '  run();\n'.repeat(198) + '}',
  'cloud/bypass.ts': '/* eslint-disable @typescript-eslint/no-explicit-any */\nexport const count: any = 0;',
  'core/browser.ts': "import { document } from 'browser'; export const title = document.title;",
  'core/dom.ts': 'export const host = window.document;',
  'core/view.ts': "export { mode } from '../app/index.js';",
  'core/service.ts': "import { result } from '@mania-match/cloud'; export const data = result;",
  'core/missing.ts': `type Turn = { kind: 'merge' } | { kind: 'blast' };
    export function label(turn: Turn) {
      switch (turn.kind) { case 'merge': return 'Joined'; }
    }`,
  'cloud/oversize.ts': 'export const score = 0;\n' + '// note\n'.repeat(300),
  'app/large.ts': 'export function render() {\n' + '  draw();\n'.repeat(39) + '}',
  'cloud/branches.ts': 'export function send(ok: boolean) { ' + 'if (ok) post(); '.repeat(8) + '}',
  'core/test/cast.test.ts': 'export const first = (x: unknown) => x as any; export const score = (x: unknown) => x as number;',
  'core/index.ts': "export { score } from './points.js';",
  'core/points.ts': 'export const score = 0; export const spare = 1; const forgotten = 2;',
  'cloud/unused.ts': 'export const unused = 0;',
  'app/index.ts': 'export const mode = "cricket";',
  'cloud/index.ts': 'export const result = true;',
};
let reports;
before(() => {
  const cwd = mkdtempSync(join(tmpdir(), 'mania-lint-'));
  try {
    for (const file of ['package.json', 'eslint.config.js', 'tsconfig.base.json']) {
      copyFileSync(file, join(cwd, file));
    }
    symlinkSync(join(process.cwd(), 'node_modules'), join(cwd, 'node_modules'), 'dir');
    for (const [name, input] of Object.entries(samples)) {
      const dest = join(cwd, name);
      mkdirSync(dirname(dest), { recursive: true });
      writeFileSync(dest, input);
    }
    const run = spawnSync('npm', ['run', '--silent', 'lint', '--', '--format', 'json'], { cwd, encoding: 'utf8' });
    assert.ok([0, 1].includes(run.status), run.stderr);
    reports = new Map(JSON.parse(run.stdout).map(r => [relative(cwd, r.filePath), r.messages]));
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});

test('npm run lint visits valid modules in all three workspaces', () => {
  for (const name of ['core', 'app', 'cloud']) assert.deepEqual(reports.get(name + '/index.ts'), []);
});

function reject(name, ...rules) {
  test(name + ' rejects ' + rules.join(', '), () => {
    assert.ok(reports.has(name), JSON.stringify([...reports.keys()]));
    const errors = reports.get(name).filter(m => m.severity === 2).map(m => m.ruleId);
    for (const rule of rules) assert.ok(errors.includes(rule), name + ' did not reject ' + rule);
  });
}

reject('core/test/cast.test.ts',
  '@typescript-eslint/no-explicit-any', '@typescript-eslint/no-unsafe-type-assertion');
reject('app/large.ts', 'max-lines-per-function');
reject('cloud/branches.ts', 'complexity');
reject('cloud/oversize.ts', 'max-lines');
reject('core/missing.ts', '@typescript-eslint/switch-exhaustiveness-check');

test('lint rejects spare but allows the public score', () => {
  const points = reports.get('core/points.ts');
  const dead = points.filter(m => m.ruleId === 'import-x/no-unused-modules');
  assert.ok(dead.some(m => m.message.includes('spare')), 'unused spare export escaped lint');
  assert.ok(dead.every(m => !m.message.includes('score')));
});
reject('core/points.ts', '@typescript-eslint/no-unused-vars');
reject('cloud/unused.ts', 'import-x/no-unused-modules');
reject('core/dom.ts', 'no-restricted-globals');
for (const file of ['browser', 'view', 'service']) reject('core/' + file + '.ts', 'no-restricted-imports');
reject('core/test/nested.test.ts', '@typescript-eslint/no-explicit-any');
reject('app/long.ts', 'max-lines-per-function');
reject('cloud/bypass.ts', '@typescript-eslint/no-explicit-any');

for (const probe of ['sleep', 'today', 'clock', 'dom']) {
  reject('core/test/' + probe + '.test.ts', 'no-restricted-globals');
}
reject('core/test/wait.test.ts', 'no-restricted-imports');

for (const file of ['core/chance.ts', 'core/test/chance.test.ts']) reject(file, 'no-restricted-properties');
for (const file of ['clock', 'global-clock']) reject('core/src/' + file + '.ts', 'no-restricted-globals');
