#!/bin/bash
set -eu
cd "$(dirname "$0")/../../.."
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cp -R core package.json eslint.config.js tsconfig.base.json "$tmp"
ln -s "$PWD/node_modules" "$tmp/node_modules"
timer="$PWD/tools/test-time.mjs"
cd "$tmp"
date -u
echo 'Remove the key comparison, leaving the function callable.'
cp core/src/key.ts original
sed -i '/return first.key === second.key/d' core/src/key.ts
if npm test -w core >run.log 2>&1; then exit 1; fi
grep -m1 'AssertionError' run.log
mv original core/src/key.ts
echo 'Use the current calendar day in a core test.'
echo 'export const day = new Date().getDay();' >core/test/day.test.ts
if node_modules/.bin/eslint core/test/day.test.ts >lint.log 2>&1; then exit 1; fi
grep 'no-restricted-globals' lint.log
rm core/test/day.test.ts
echo 'Inject a test that stalls for seven seconds.'
cat >core/test/slow.test.ts <<'JS'
import { test } from 'node:test';
void test('Stalled case', () => { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 7000); });
JS
if node "$timer" >slow.log 2>&1; then exit 1; fi
grep 'Core tests took' slow.log
grep 'exceeded the 5000 ms limit' slow.log
rm core/test/slow.test.ts
node "$timer" >clean.log
grep 'Core tests took' clean.log
echo 'All three failures detected. Restored suite passed.'
