import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import ts from 'typescript';
import pkg from '../package.json' with { type: 'json' };

test('every workspace rejects unchecked moves, null strings and present but undefined optional fields', t => {
  const root = mkdtempSync(join(tmpdir(), 'mania-types-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const config = join(root, 'tsconfig.base.json');
  copyFileSync(new URL('../tsconfig.base.json', import.meta.url), config);
  const probes = pkg.workspaces.map(dir => {
    mkdirSync(join(root, dir));
    const file = join(root, dir, 'probe.ts');
    writeFileSync(file, [
      'export const first = (moves: number[]): number => moves[0];',
      'export const title: string = null;',
      'export const round: { legacyTurns?: number } = { legacyTurns: undefined };',
      'export const safe = (moves: number[]): number => moves[0] ?? 0;',
    ].join('\n'));
    return file;
  });
  const settings = ts.getParsedCommandLineOfConfigFile(config, {}, {
    ...ts.sys, onUnRecoverableConfigFileDiagnostic: error => assert.fail(String(error.messageText)),
  });
  assert.deepEqual(settings.errors, []);
  const program = ts.createProgram(settings.fileNames, settings.options);
  const diagnostics = ts.getPreEmitDiagnostics(program);
  for (const file of probes) {
    const errors = diagnostics.filter(d => d.file?.fileName === file);
    assert.deepEqual(errors.map(d => [d.file.getLineAndCharacterOfPosition(d.start).line + 1, d.code]),
      [[1, 2322], [2, 2322], [3, 2375]], file + ' must reject unsafe reads, nulls and explicit undefined');
  }
});
