import assert from 'node:assert/strict';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { inspectInstallation, type Inspection } from '../src/check/doctor.ts';
import { runDoctor } from '../src/cli/doctor.ts';
import { runInit } from '../src/cli/init.ts';
import { renderBatonConfig } from '../src/profile/config.ts';
import { ROLE_NAMES } from '../src/profile/types.ts';
import { baton, seedSessions, tmpProject } from './helpers.ts';

async function install(project: string, global = false): Promise<void> {
  assert.equal(await runInit({ cwd: project, global, yes: true, dryRun: false,
    profile: 'pro', version: '0.1.0', out: () => {} }), 0);
}

function yaml(project: string, role: string, field: string, value: string, mode: 'fixed' | 'auto' = 'fixed'): void {
  writeFileSync(path.join(project, '.baton/baton.yaml'), renderBatonConfig({
    mode, profile: 'pro', roles: { [role]: { [field]: value } },
  }));
}

function nativeFile(project: string, role: string): string {
  return path.join(project, role === 'root' ? '.codex/config.toml' : `.codex/agents/${role}.toml`);
}

function native(project: string, role: string, field: string, value: string | null): void {
  const file = nativeFile(project, role);
  const text = readFileSync(file, 'utf8');
  const pattern = new RegExp(`^${field} = .*\n`, 'm');
  assert.match(text, pattern);
  writeFileSync(file, text.replace(pattern, value === null ? '' : `${field} = "${value}"\n`));
}

function drift(result: Inspection) {
  return result.checks.filter((check) => check.detail.includes('YAML-vs-native drift'));
}

function snapshot(project: string): Record<string, string> {
  return Object.fromEntries(readdirSync(project, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => { const file = path.join(entry.parentPath, entry.name); return [file, readFileSync(file).toString('hex')]; }));
}

for (const role of ['root', ...ROLE_NAMES]) {
  for (const [field, value] of [['model', 'custom-model'], ['model_reasoning_effort', 'ultra']]) {
    test(`YAML-only ${role} ${field} drift preserves declarations and baseline`, async () => {
      const project = tmpProject();
      await install(project);
      const original = inspectInstallation(project, false, false).declarations[role];
      yaml(project, role, field, value);
      const before = snapshot(project);
      const ordinary = inspectInstallation(project, false, false);
      assert.equal(ordinary.baselineIntact, true);
      assert.deepEqual(ordinary.declarations[role], original);
      assert.equal(drift(ordinary).length, 1);
      assert.equal(drift(ordinary)[0].status, 'warn');
      assert.match(drift(ordinary)[0].subject, new RegExp(role));
      assert.ok(drift(ordinary)[0].detail.includes(field));
      assert.ok(drift(ordinary)[0].detail.includes(`expected "${value}"`));
      assert.ok(drift(ordinary)[0].detail.includes(`actual "${field === 'model' ? original.model : original.effort}"`));
      const strict = inspectInstallation(project, false, true);
      assert.equal(strict.baselineIntact, true);
      assert.equal(drift(strict)[0].status, 'fail');
      assert.deepEqual(snapshot(project), before);
    });
  }
}

test('native-only drift and matching YAML edits remain separate from fingerprint integrity', async () => {
  const project = tmpProject();
  await install(project);
  native(project, 'worker', 'model', 'custom-model');
  native(project, 'worker', 'model_reasoning_effort', 'low');
  const changed = inspectInstallation(project, false, false);
  assert.equal(changed.baselineIntact, false);
  assert.equal(drift(changed).length, 2);
  assert.ok(drift(changed).every((check) => check.status === 'warn'));
  assert.deepEqual(changed.declarations.worker, { model: 'custom-model', effort: 'low' });
  writeFileSync(path.join(project, '.baton/baton.yaml'), renderBatonConfig({ mode: 'fixed', profile: 'pro',
    roles: { worker: { model: 'custom-model', model_reasoning_effort: 'low' } } }));
  const before = snapshot(project);
  const matching = inspectInstallation(project, false, true);
  assert.equal(drift(matching).length, 0);
  assert.equal(matching.baselineIntact, false);
  assert.ok(matching.checks.some((check) => check.subject === 'fixed baseline' && check.status === 'fail'));
  assert.deepEqual(snapshot(project), before);
});

test('auto omitted native fields inherit without drift or new validation failure', async () => {
  const project = tmpProject();
  await install(project);
  yaml(project, 'root', 'model', 'custom-model', 'auto');
  for (const role of ['root', ...ROLE_NAMES]) {
    native(project, role, 'model', null);
    native(project, role, 'model_reasoning_effort', null);
  }
  const result = inspectInstallation(project, false, false);
  assert.equal(drift(result).length, 0);
  assert.ok(result.checks.every((check) => check.status !== 'fail'));
  assert.ok(Object.values(result.declarations).every((declaration) => declaration.model === null && declaration.effort === null));
  assert.ok(inspectInstallation(project, false, true).checks.some((check) => check.status === 'fail'));
});

test('global unmanaged root is not a YAML drift target, present or absent', () => {
  const project = tmpProject();
  const home = tmpProject();
  const env = { HOME: home, CODEX_HOME: path.join(home, '.codex') };
  const initialized = baton(project, ['init', '--global', '--profile', 'pro', '--yes'], env);
  assert.equal(initialized.code, 0, initialized.out + initialized.err);
  const absent = baton(project, ['doctor', '--global'], env);
  assert.equal(absent.code, 0, absent.out + absent.err);
  assert.match(absent.out, /unverified\s+root:/);
  assert.doesNotMatch(absent.out, /YAML-vs-native drift|warn\s+baseline/);
  writeFileSync(nativeFile(home, 'root'), 'model = "custom-global-model"\nmodel_reasoning_effort = "low"\n');
  const before = snapshot(home);
  const present = baton(project, ['doctor', '--global'], env);
  assert.equal(present.code, 0, present.out + present.err);
  assert.doesNotMatch(present.out, /YAML-vs-native drift|warn\s+baseline/);
  assert.match(present.out, /ok\s+root: custom-global-model \/ low/);
  assert.deepEqual(snapshot(home), before);
});

test('runDoctor warns normally and fails fixed for an unobserved role YAML drift', async () => {
  const project = tmpProject();
  await install(project);
  const sessionsDir = seedSessions(project);
  yaml(project, 'reviewer', 'model', 'custom-reviewer');
  const before = snapshot(project);
  const normal: string[] = [];
  assert.equal(await runDoctor({ cwd: project, global: false, fixed: false, online: false,
    sessionsDir, out: (line) => normal.push(line) }), 0);
  assert.match(normal.join('\n'), /warn.*reviewer.*YAML-vs-native drift.*expected "custom-reviewer".*actual/);
  const fixed: string[] = [];
  assert.equal(await runDoctor({ cwd: project, global: false, fixed: true, online: false,
    sessionsDir, out: (line) => fixed.push(line) }), 1);
  assert.match(fixed.join('\n'), /fail.*reviewer.*YAML-vs-native drift/);
  assert.match(fixed.join('\n'), /unverified\s+role reviewer: not observed/);
  assert.match(fixed.join('\n'), /worker \(Worker\).*match/);
  assert.deepEqual(snapshot(project), before);
});
