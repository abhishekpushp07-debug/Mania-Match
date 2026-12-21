import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// Compiling in isolation keeps the recovered TypeScript unchanged.
export async function loadGuide() {
  const directory = mkdtempSync(join(tmpdir(), 'mania-guide-'));
  try {
    writeFileSync(join(directory, 'package.json'), '{"type":"module"}');
    execFileSync(
      process.execPath,
      [
        'node_modules/typescript/bin/tsc',
        '--strict',
        '--noUncheckedIndexedAccess',
        '--exactOptionalPropertyTypes',
        '--target',
        'es2023',
        '--module',
        'esnext',
        '--moduleResolution',
        'bundler',
        '--outDir',
        directory,
        'rebuild/legacy/guide/solver.ts',
        'rebuild/legacy/guide/level.ts',
      ],
      { stdio: 'inherit' },
    );

    const load = (name) => import(pathToFileURL(join(directory, name + '.js')).href);
    return {
      engine: await load('engine'),
      solver: await load('solver'),
      level: await load('level'),
    };
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}
