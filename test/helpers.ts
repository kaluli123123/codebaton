// Shared helpers for the CLI tests: run the CLI as a subprocess and seed rollout fixtures.
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { testEnvironment } from './environment.ts';

const CLI = path.join(import.meta.dirname, '..', 'src', 'cli', 'main.ts');
const FIXTURES = path.join(import.meta.dirname, 'fixtures', 'sessions');

export function tmpProject(): string {
  return mkdtempSync(path.join(os.tmpdir(), 'baton-cli-'));
}

export function baton(cwd: string, args: string[], env: NodeJS.ProcessEnv = {}) {
  const r = spawnSync(process.execPath, [CLI, ...args], {
    cwd,
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'pipe'],
    env: testEnvironment(cwd, env),
  });
  return { code: r.status, out: r.stdout, err: r.stderr };
}

/**
 * Copies the sanitized rollout fixtures (one root thread + one worker thread of a real
 * codex-cli 0.153.4 session) into `<project>/sessions`, binding their `cwd` to `project`.
 */
export function seedSessions(project: string): string {
  const sessions = path.join(project, 'sessions');
  const day = path.join('2026', '09', '14');
  mkdirSync(path.join(sessions, day), { recursive: true });
  const cwd = realpathSync(project);
  for (const name of readdirSync(path.join(FIXTURES, day))) {
    const text = readFileSync(path.join(FIXTURES, day, name), 'utf8').replaceAll('__CWD__', cwd);
    writeFileSync(path.join(sessions, day, name), text);
  }
  return sessions;
}

export const FIXTURE_ROOT = '00000000-0000-4000-8000-000000000001';
export const FIXTURE_WORKER = '00000000-0000-4000-8000-000000000003';
