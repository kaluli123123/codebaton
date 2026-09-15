import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { parse } from 'smol-toml';
import { testEnvironment } from './environment.ts';

const CLI = path.join(import.meta.dirname, '..', 'src', 'cli', 'main.ts');

function baton(cwd: string, ...args: string[]) {
  const r = spawnSync(process.execPath, [CLI, ...args], { cwd, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], env: testEnvironment(cwd) });
  return { code: r.status, out: r.stdout, err: r.stderr };
}

test('init --profile pro writes the Codex files, is idempotent, and keeps local edits', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'baton-cli-'));
  writeFileSync(path.join(dir, 'AGENTS.md'), '# Project rules\n');

  const first = baton(dir, 'init', '--profile', 'pro', '--yes');
  assert.equal(first.code, 0, first.err);

  for (const role of ['explorer', 'researcher', 'worker', 'tester', 'reviewer']) {
    const toml = parse(readFileSync(path.join(dir, '.codex', 'agents', `${role}.toml`), 'utf8'));
    assert.equal(toml.name, role);
    assert.ok(typeof toml.model === 'string' && toml.model.length > 0, `${role} must pin a model`);
    assert.ok(typeof toml.model_reasoning_effort === 'string', `${role} must pin an effort`);
    assert.ok(typeof toml.developer_instructions === 'string' && toml.developer_instructions.length > 100);
  }
  const reviewer = parse(readFileSync(path.join(dir, '.codex', 'agents', 'reviewer.toml'), 'utf8'));
  assert.equal(reviewer.sandbox_mode, 'read-only');
  const worker = parse(readFileSync(path.join(dir, '.codex', 'agents', 'worker.toml'), 'utf8'));
  assert.equal(worker.sandbox_mode, 'workspace-write');

  const config = parse(readFileSync(path.join(dir, '.codex', 'config.toml'), 'utf8'));
  assert.equal(config.model, 'gpt-6-astra');
  assert.equal(config.model_reasoning_effort, 'medium');
  assert.equal(config.approval_policy, undefined, 'session approval policy must stay the user\'s');
  assert.equal(config.sandbox_mode, undefined, 'session sandbox must stay the user\'s');

  const skill = readFileSync(path.join(dir, '.agents', 'skills', 'baton-orchestrator', 'SKILL.md'), 'utf8');
  assert.match(skill, /^---\nname: baton-orchestrator\n/);
  assert.match(skill, /\| reviewer \|.*\| gpt-6-astra \/ low \|/);

  const agents = readFileSync(path.join(dir, 'AGENTS.md'), 'utf8');
  assert.match(agents, /^# Project rules\n/);
  assert.equal(agents.split('<!-- baton:begin -->').length, 2);
  assert.ok(existsSync(path.join(dir, '.baton', 'baton.yaml')));
  assert.ok(existsSync(path.join(dir, '.baton', 'fingerprint.json')));

  const second = baton(dir, 'init', '--yes');
  assert.equal(second.code, 0, second.err);
  assert.match(second.out, /Nothing to do/);
  assert.equal(readFileSync(path.join(dir, 'AGENTS.md'), 'utf8'), agents);

  writeFileSync(path.join(dir, '.codex', 'agents', 'reviewer.toml'), 'name = "reviewer"\nmodel = "mine"\n');
  const third = baton(dir, 'init', '--yes');
  assert.equal(third.code, 0, third.err);
  assert.match(third.out, /keep\s+\.codex\/agents\/reviewer\.toml/);
  assert.equal(readFileSync(path.join(dir, '.codex', 'agents', 'reviewer.toml'), 'utf8'), 'name = "reviewer"\nmodel = "mine"\n');
});

test('init without --yes refuses to write when stdin is not a terminal', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'baton-cli-'));
  const r = baton(dir, 'init', '--profile', 'pro');
  assert.equal(r.code, 1);
  assert.match(r.err, /--yes/);
  assert.equal(existsSync(path.join(dir, '.codex')), false);
});

test('init --dry-run shows the plan and writes nothing', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'baton-cli-'));
  const r = baton(dir, 'init', '--profile', 'pro', '--dry-run');
  assert.equal(r.code, 0, r.err);
  assert.match(r.out, /create\s+\.codex\/agents\/worker\.toml/);
  assert.equal(existsSync(path.join(dir, '.codex')), false);
  assert.equal(existsSync(path.join(dir, '.baton')), false);
});

test('baton.yaml pins the profile: a conflicting --profile is an error', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'baton-cli-'));
  assert.equal(baton(dir, 'init', '--profile', 'pro', '--yes').code, 0);
  const r = baton(dir, 'init', '--profile', 'plus', '--yes');
  assert.equal(r.code, 1);
  assert.match(r.err, /pins profile "pro"/);
});

test('unknown command and unknown profile fail with a usage message', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'baton-cli-'));
  assert.equal(baton(dir, 'frobnicate').code, 2);
  const r = baton(dir, 'init', '--profile', 'nope', '--yes');
  assert.equal(r.code, 1);
  assert.match(r.err, /Unknown profile "nope"/);
});
