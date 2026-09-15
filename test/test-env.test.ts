import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { test } from 'node:test';
import { baton, tmpProject } from './helpers.ts';
import { testEnvironment } from './environment.ts';

test('test environments isolate ambient configuration without changing the parent', () => {
  const cwd = tmpProject();
  const ambient = { ...process.env, HOME: '/hostile-home', CODEX_HOME: '/hostile-codex', CLAUDE_CONFIG_DIR: '/hostile-claude', CODEBATON_LANG: 'ja', BATON_CODEX: '/hostile-native' };
  const before = { ...ambient };
  const env = testEnvironment(cwd, {}, ambient);
  assert.deepEqual(ambient, before);
  assert.equal(env.CODEBATON_LANG, 'en');
  assert.equal(env.CLAUDE_CONFIG_DIR, '');
  assert.ok(env.HOME && existsSync(env.HOME));
  assert.notEqual(env.HOME, ambient.HOME);
  assert.notEqual(env.HOME, cwd);
  assert.ok(!env.HOME.startsWith(cwd + path.sep));
  assert.equal(env.CODEX_HOME, path.join(env.HOME, '.codex'));
  assert.equal(env.BATON_CODEX, path.join(env.HOME, 'native-probe-disabled'));
  assert.equal(existsSync(env.BATON_CODEX!), false);
  assert.equal(testEnvironment(cwd).HOME, env.HOME);
  assert.notEqual(testEnvironment(tmpProject()).HOME, env.HOME);
});

test('explicit test environment overrides win, including unset and empty values', () => {
  const cwd = tmpProject(); const home = tmpProject();
  const env = testEnvironment(cwd, { HOME: home, CODEBATON_LANG: 'ja', CLAUDE_CONFIG_DIR: 'explicit', BATON_CODEX: 'fake' });
  assert.equal(env.HOME, home);
  assert.equal(env.CODEX_HOME, path.join(home, '.codex'));
  assert.equal(env.CODEBATON_LANG, 'ja');
  assert.equal(env.CLAUDE_CONFIG_DIR, 'explicit');
  assert.equal(env.BATON_CODEX, 'fake');
  for (const value of ['', undefined]) {
    assert.equal(testEnvironment(cwd, { HOME: home, CODEX_HOME: value }).CODEX_HOME, value);
  }
  assert.equal(testEnvironment(cwd, { CODEX_HOME: '/explicit-codex' }).CODEX_HOME, '/explicit-codex');
});

test('global CLI operations persist in the explicit fake home and preserve external config', () => {
  const cwd = tmpProject(); const home = tmpProject();
  for (const codexHome of ['', undefined]) {
    const env = { HOME: home, CODEX_HOME: codexHome };
    const result = baton(cwd, ['init', '--global', '--profile', 'pro', '--yes'], env);
    assert.equal(result.code, 0, result.err);
    assert.ok(existsSync(path.join(home, '.codex', 'agents', 'worker.toml')));
    assert.equal(existsSync(path.join(cwd, '.codex')), false);
    assert.equal(baton(cwd, ['doctor', '--global'], env).code, 0);
  }
  const sentinel = path.join(home, '.codex', 'config.toml');
  writeFileSync(sentinel, '# Native settings stay untouched\n');
  assert.equal(baton(cwd, ['clean', '--global', '--yes'], { HOME: home, CODEX_HOME: '' }).code, 0);
  assert.equal(readFileSync(sentinel, 'utf8'), '# Native settings stay untouched\n');
});

test('default CLI discovery cannot read rollout evidence from the ambient Codex home', () => {
  const cwd = tmpProject(); const ambientHome = tmpProject(); const ambientCodex = tmpProject();
  const sessions = path.join(ambientCodex, 'sessions'); mkdirSync(sessions);
  const file = path.join(sessions, 'rollout-ambient.jsonl');
  const evidence = JSON.stringify({ type: 'session_meta', payload: { id: 'ambient-secret-session', cwd } }) + '\n';
  writeFileSync(file, evidence);
  const cli = path.join(import.meta.dirname, '..', 'src', 'cli', 'main.ts');
  const env = testEnvironment(cwd, {}, { ...process.env, HOME: ambientHome, CODEX_HOME: ambientCodex });
  const result = spawnSync(process.execPath, [cli, 'usage', '--json'], { cwd, encoding: 'utf8', env });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout).sessions, []);
  assert.ok(!result.stdout.includes('ambient-secret-session'));
  assert.equal(readFileSync(file, 'utf8'), evidence);
  const explicit = spawnSync(process.execPath, [cli, 'usage', '--json'], {
    cwd, encoding: 'utf8', env: testEnvironment(cwd, { CODEX_HOME: ambientCodex }),
  });
  assert.equal(explicit.status, 0, explicit.stderr);
  assert.equal(JSON.parse(explicit.stdout).sessions[0].root, 'ambient-secret-session');
});
