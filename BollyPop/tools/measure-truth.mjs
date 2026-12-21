import assert from 'node:assert/strict';
import { run } from 'node:test';

const events = run({
  files: ['core/test/truth.test.ts'],
  testNamePatterns: [/^One million fits/],
  concurrency: 1,
});
let duration;
for await (const { type, data } of events) {
  if (type === 'test:fail') throw data.details.error;
  if (type === 'test:pass' && data.name.startsWith('One million fits')) duration = data.details.duration_ms;
}
assert.ok(Number.isFinite(duration), 'Missing truth benchmark result');
console.log('1,000,000 local lookups in', duration.toFixed(3), 'ms');
assert.ok(duration < 1000, 'Lookup budget exceeded');
