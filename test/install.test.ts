import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { applyInstall, planInstall, type Baseline } from '../src/generate/install.ts';
import { SECTION_BEGIN, SECTION_END, type Artifact } from '../src/generate/render.ts';

function tmp(): string {
  return mkdtempSync(path.join(os.tmpdir(), 'baton-install-'));
}

function install(artifacts: Artifact[], baseline: Baseline): { actions: string[]; baseline: Baseline } {
  const steps = planInstall(artifacts, baseline);
  return { actions: steps.map((s) => s.action), baseline: applyInstall(steps, baseline) };
}

test('a generated file is created, then left alone, then replaced only while it still matches what we wrote', () => {
  const dir = tmp();
  const file: Artifact = { path: path.join(dir, '.codex', 'agents', 'worker.toml'), content: 'v1\n', kind: 'file' };

  const first = install([file], {});
  assert.deepEqual(first.actions, ['create']);
  assert.equal(readFileSync(file.path, 'utf8'), 'v1\n');

  const second = install([file], first.baseline);
  assert.deepEqual(second.actions, ['same']);

  const upgraded = install([{ ...file, content: 'v2\n' }], second.baseline);
  assert.deepEqual(upgraded.actions, ['update']);
  assert.equal(readFileSync(file.path, 'utf8'), 'v2\n');

  writeFileSync(file.path, 'v2 plus my edit\n');
  const afterEdit = install([{ ...file, content: 'v3\n' }], upgraded.baseline);
  assert.deepEqual(afterEdit.actions, ['keep']);
  assert.equal(readFileSync(file.path, 'utf8'), 'v2 plus my edit\n');
});

test('a file we never recorded is never overwritten', () => {
  const dir = tmp();
  const file: Artifact = { path: path.join(dir, 'AGENTS-like.toml'), content: 'ours\n', kind: 'file' };
  writeFileSync(file.path, 'theirs\n');
  const r = install([file], {});
  assert.deepEqual(r.actions, ['keep']);
  assert.equal(readFileSync(file.path, 'utf8'), 'theirs\n');
});

test('the AGENTS.md section is appended once and later updated in place', () => {
  const dir = tmp();
  const agents = path.join(dir, 'AGENTS.md');
  writeFileSync(agents, '# Existing rules\n\nKeep me.');
  const section = (body: string): Artifact => ({
    path: agents,
    content: `${SECTION_BEGIN}\n${body}\n${SECTION_END}\n`,
    kind: 'section',
  });

  const first = install([section('roles v1')], {});
  assert.deepEqual(first.actions, ['append']);
  assert.equal(readFileSync(agents, 'utf8'), `# Existing rules\n\nKeep me.\n\n${SECTION_BEGIN}\nroles v1\n${SECTION_END}\n`);

  const again = install([section('roles v1')], first.baseline);
  assert.deepEqual(again.actions, ['same']);
  assert.equal(readFileSync(agents, 'utf8').split(SECTION_BEGIN).length, 2, 'section must not be appended twice');

  const updated = install([section('roles v2')], again.baseline);
  assert.deepEqual(updated.actions, ['update']);
  assert.equal(readFileSync(agents, 'utf8'), `# Existing rules\n\nKeep me.\n\n${SECTION_BEGIN}\nroles v2\n${SECTION_END}\n`);

  writeFileSync(agents, readFileSync(agents, 'utf8').replace('roles v2', 'roles v2, hand-tuned'));
  const edited = install([section('roles v3')], updated.baseline);
  assert.deepEqual(edited.actions, ['keep']);
  assert.match(readFileSync(agents, 'utf8'), /hand-tuned/);
});

test('symlinks and directories at a target path are skipped', () => {
  const dir = tmp();
  const link = path.join(dir, 'link.toml');
  writeFileSync(path.join(dir, 'real.toml'), 'real\n');
  symlinkSync(path.join(dir, 'real.toml'), link);
  const asDir = path.join(dir, 'dir.toml');
  mkdirSync(asDir);

  const r = install(
    [
      { path: link, content: 'new\n', kind: 'file' },
      { path: asDir, content: 'new\n', kind: 'file' },
    ],
    {},
  );
  assert.deepEqual(r.actions, ['skip-symlink', 'skip-not-file']);
  assert.equal(readFileSync(path.join(dir, 'real.toml'), 'utf8'), 'real\n');
  assert.deepEqual(r.baseline, {});
});
