// Run all tests, including direct API calls, in an isolated child environment.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { testEnvironment } from '../test/environment.ts';

const cwd = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2);
const child = spawn(process.execPath, ['--test', ...(args.length ? args : ['test/**/*.test.ts'])], {
  cwd,
  stdio: 'inherit',
  env: testEnvironment(cwd),
});
child.once('error', error => {
  console.error(error.message);
  process.exitCode = 1;
});
child.once('exit', (code, signal) => {
  process.exitCode = code ?? (signal ? 1 : 0);
});
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => child.kill(signal));
}
