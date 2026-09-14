import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, unlinkSync, chmodSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { baton, seedSessions, tmpProject } from './helpers.ts';

function setup() {
  const project = tmpProject();
  assert.equal(baton(project, ['init', '--profile', 'pro', '--yes']).code, 0);
  return { project, sessions: seedSessions(project) };
}

test('Fixed matches are qualified as observed coverage and unobserved roles stay unverified', () => {
  const { project, sessions } = setup();
  const result = baton(project, ['doctor', '--fixed', '--sessions-dir', sessions]);
  assert.equal(result.code, 0, result.out + result.err);
  assert.match(result.out, /Observed coverage: 2\/6/);
  assert.match(result.out, /unverified\s+role reviewer: not observed/);
  assert.match(result.out, /not bound to historical runs/);
});

test('Fixed rejects baseline drift in an unobserved role and a missing fingerprint', () => {
  const { project, sessions } = setup();
  const file = path.join(project, '.codex/agents/reviewer.toml');
  writeFileSync(file, readFileSync(file, 'utf8') + '\n# Local edit\n');
  const drift = baton(project, ['doctor', '--fixed', '--sessions-dir', sessions]);
  assert.equal(drift.code, 1);
  assert.match(drift.out, /fail\s+fixed baseline/);
  unlinkSync(path.join(project, '.baton/fingerprint.json'));
  const missing = baton(project, ['doctor', '--fixed', '--sessions-dir', sessions]);
  assert.equal(missing.code, 1);
  assert.match(missing.out, /fail\s+baseline/);
});

test('doctor rejects malformed role TOML but still checks independent roles', () => {
  const { project } = setup();
  writeFileSync(path.join(project, '.codex/agents/worker.toml'), 'name = [invalid');
  const result = baton(project, ['doctor']);
  assert.equal(result.code, 1);
  assert.match(result.out, /fail\s+role worker/);
  assert.match(result.out, /ok\s+role reviewer/);
});

test('online malformed output stays unverified, never successful evidence', () => {
  const { project } = setup();
  const executable = path.join(project, 'fake-codex');
  writeFileSync(executable, '#!/bin/sh\nprintf not-json\n');
  chmodSync(executable, 0o755);
  const result = baton(project, ['doctor', '--online'], { BATON_CODEX: executable });
  assert.equal(result.code, 0, result.out + result.err);
  assert.match(result.out, /unverified\s+codex doctor: probe did not return valid JSON evidence/);
});

test('command-specific flags and extra positional arguments are rejected', () => {
  const project = tmpProject();
  for (const args of [['usage', '--global'], ['doctor', '--yes'], ['clean', '--profile', 'pro'], ['init', 'extra']]) {
    assert.equal(baton(project, args).code, 2, args.join(' '));
  }
});

test('Fixed rejects an effort switch even when the final context matches', () => {
  const { project, sessions } = setup();
  const day = path.join(sessions, '2026/09/14');
  const file = path.join(day, readdirSync(day).sort()[0]!);
  const lines = readFileSync(file, 'utf8').trim().split('\n');
  const index = lines.findIndex((line) => JSON.parse(line).type === 'turn_context');
  const changed = JSON.parse(lines[index]!);
  changed.payload.effort = 'low';
  lines.splice(index, 0, JSON.stringify(changed));
  writeFileSync(file, lines.join('\n') + '\n');
  const result = baton(project, ['doctor', '--fixed', '--sessions-dir', sessions]);
  assert.equal(result.code, 1, result.out + result.err);
  assert.match(result.out, /root\s+gpt-6-astra \/ medium\s+gpt-6-astra \/ medium\s+mismatch/);
});

test('doctor validates fingerprint metadata, not only hashes', () => {
  const { project } = setup();
  const file = path.join(project, '.baton/fingerprint.json');
  const fp = JSON.parse(readFileSync(file, 'utf8'));
  fp.profile = 'different';
  writeFileSync(file, JSON.stringify(fp));
  const result = baton(project, ['doctor']);
  assert.equal(result.code, 1);
  assert.match(result.out, /fail\s+baseline: invalid fingerprint metadata/);
});
