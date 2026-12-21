import { globSync } from 'node:fs';
import { importX } from 'eslint-plugin-import-x';
import { createTypeScriptImportResolver } from 'eslint-import-resolver-typescript';
import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import ts from 'typescript-eslint';

const modules = globSync('{core,app,cloud,tools}/**/*.ts');
const entries = globSync(['{core,app,cloud}/index.ts', '{core,app,cloud,tools}/**/*.test.ts']);

export default defineConfig(
  globalIgnores(['rebuild/.local/**', '**/dist/**', '**/.aws-sam/**']),
  { linterOptions: { noInlineConfig: true, reportUnusedDisableDirectives: 'error' } },
  {
    files: ['**/*.{js,mjs,cjs}'],
    extends: [js.configs.recommended],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
  {
    files: ['{core,app,cloud,tools}/**/*.ts'],
    extends: [js.configs.recommended, ts.configs.strictTypeChecked],
    plugins: { 'import-x': importX },
    settings: {
      'import-x/extensions': ['.ts'],
      'import-x/parsers': { '@typescript-eslint/parser': ['.ts'] },
      'import-x/resolver-next': [createTypeScriptImportResolver({ project: './tsconfig.base.json' })],
    },
    rules: {
      '@typescript-eslint/no-unused-vars': 'error',
      'import-x/no-unused-modules': ['error', {
        src: modules,
        ignoreExports: entries,
        unusedExports: true,
        missingExports: true,
      }],
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      'max-lines': ['error', 300],
      'max-lines-per-function': ['error', 40],
      complexity: ['error', 8],
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unsafe-type-assertion': 'error',
    },
    languageOptions: {
      parserOptions: { project: './tsconfig.base.json', tsconfigRootDir: import.meta.dirname },
    },
  },
  { files: ['core/**/*.ts'], rules: coreRules() },
  {
    files: ['core/**/*.test.ts', 'core/test/**/*.ts'],
    rules: coreRules(
      ['setTimeout', 'setInterval', 'setImmediate', 'requestAnimationFrame', 'performance',
        'process', 'Temporal'],
      [{ regex: '^(node:)?(timers|perf_hooks|process)(/|$)', message: 'Use a fixed input for time.' }],
    ),
  },
);

function coreRules(extraGlobals = [], extraImports = []) {
  const browser = ['window', 'document', 'navigator', 'localStorage', 'sessionStorage'];
  const boundary = {
    regex: '(^|/)(app|cloud|browser|document|window)(/|$)',
    message: 'Pass data into core. Keep rendering and services outside the rules.',
  };
  return {
    'no-restricted-properties': ['error', {
      object: 'Math', property: 'random', message: 'Pass a seeded draw into the board.',
    }],
    'no-restricted-globals': ['error', {
      globals: [...browser, 'Date', ...extraGlobals],
      checkGlobalObject: true,
    }],
    'no-restricted-imports': ['error', { patterns: [boundary, ...extraImports] }],
  };
}
