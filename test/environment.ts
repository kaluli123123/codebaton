// Test-only environment construction. Never mutate the calling process environment.
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const homes = new Map<string, string>();
process.once('exit', () => {
  for (const home of homes.values()) rmSync(home, { recursive: true, force: true });
});

export function testEnvironment(cwd: string, overrides: NodeJS.ProcessEnv = {}, ambient: NodeJS.ProcessEnv = process.env): NodeJS.ProcessEnv {
  const key = path.resolve(cwd);
  let home = homes.get(key);
  if (!home) {
    home = mkdtempSync(path.join(os.tmpdir(), 'baton-test-home-'));
    homes.set(key, home);
  }
  const targetHome = overrides.HOME || home;
  return {
    ...ambient,
    HOME: home,
    USERPROFILE: home,
    CODEX_HOME: path.join(targetHome, '.codex'),
    CLAUDE_CONFIG_DIR: '',
    CODEBATON_LANG: 'en',
    BATON_CODEX: path.join(home, 'native-probe-disabled'),
    ...overrides,
  };
}
