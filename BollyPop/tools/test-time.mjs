import { spawn } from 'node:child_process';
import { once } from 'node:events';

const limit = 5000;
const start = performance.now();
const suite = spawn('npm', ['test', '-w', 'core'], { stdio: 'inherit', detached: true });
// On the Linux runner, stop the whole group so a stuck test cannot outlive npm.
const deadline = setTimeout(() => process.kill(-suite.pid, 'SIGKILL'), limit);
const [status] = await once(suite, 'exit');
clearTimeout(deadline);
const elapsed = performance.now() - start;
console.log(`Core tests took ${elapsed.toFixed(2)} ms`);
if (elapsed > limit) console.error('Core tests exceeded the 5000 ms limit.');
process.exitCode = elapsed > limit ? 1 : status ?? 1;
