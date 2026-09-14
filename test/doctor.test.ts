import assert from 'node:assert/strict';
import { chmodSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { baton, seedSessions, tmpProject } from './helpers.ts';

function install(project: string): void {
  writeFileSync(path.join(project, 'AGENTS.md'), '# Project rules\n');
  const r = baton(project, ['init', '--profile', 'pro', '--yes']);
  assert.equal(r.code, 0, r.err);
}

function rewrite(file: string, from: RegExp, to: string): void {
  const text = readFileSync(file, 'utf8');
  assert.match(text, from);
  writeFileSync(file, text.replace(from, to));
}

test('doctor passes on a fresh install and fails when a role file loses its model', () => {
  const project = tmpProject();
  install(project);

  const ok = baton(project, ['doctor']);
  assert.equal(ok.code, 0, ok.out + ok.err);
  assert.match(ok.out, /ok\s+role worker/);
  assert.match(ok.out, /ok\s+skill/);
  assert.match(ok.out, /ok\s+AGENTS\.md/);
  assert.doesNotMatch(ok.out, /\bfail\b/);

  const worker = path.join(project, '.codex', 'agents', 'worker.toml');
  rewrite(worker, /^model = .*\n/m, '');
  const broken = baton(project, ['doctor']);
  assert.equal(broken.code, 1);
  assert.match(broken.out, /fail\s+role worker: .*model/);
  assert.match(broken.out, /warn\s+baseline .*worker\.toml.*edited/);

  rewrite(worker, /^model_reasoning_effort = .*$/m, 'model_reasoning_effort = "turbo"');
  const badEffort = baton(project, ['doctor']);
  assert.equal(badEffort.code, 1);
  assert.match(badEffort.out, /fail\s+role worker: .*"turbo"/);

  const noYaml = tmpProject();
  const uninit = baton(noYaml, ['doctor']);
  assert.equal(uninit.code, 1);
  assert.match(uninit.out + uninit.err, /baton init/);
});

test('doctor --fixed proves the latest session used the models the role files declare', () => {
  const project = tmpProject();
  install(project);
  const sessions = seedSessions(project);

  const match = baton(project, ['doctor', '--fixed', '--sessions-dir', sessions]);
  assert.equal(match.code, 0, match.out + match.err);
  assert.match(match.out, /root\s+gpt-6-astra \/ medium\s+gpt-6-astra \/ medium\s+match/);
  assert.match(match.out, /worker \(Worker\)\s+gpt-5\.6-luna \/ max\s+gpt-5\.6-luna \/ max\s+match/);

  rewrite(path.join(project, '.codex', 'agents', 'worker.toml'), /^model_reasoning_effort = "max"$/m, 'model_reasoning_effort = "low"');
  const mismatch = baton(project, ['doctor', '--fixed', '--sessions-dir', sessions]);
  assert.equal(mismatch.code, 1);
  assert.match(mismatch.out, /worker \(Worker\)\s+gpt-5\.6-luna \/ low\s+gpt-5\.6-luna \/ max\s+mismatch/);

  const elsewhere = tmpProject();
  install(elsewhere);
  const none = baton(elsewhere, ['doctor', '--fixed', '--sessions-dir', sessions]);
  assert.equal(none.code, 1);
  assert.match(none.out, /fail\s+fixed: no session logs/);
});

test('doctor --online compares the effective model reported by codex doctor --json', () => {
  const project = tmpProject();
  install(project);

  function fakeCodex(model: string): string {
    const file = path.join(project, `codex-${model}.sh`);
    writeFileSync(file, `#!/bin/sh\necho '{"codexVersion":"0.153.4","checks":{"config.load":{"details":{"model":"${model}"}}}}'\n`);
    chmodSync(file, 0o755);
    return file;
  }

  const same = baton(project, ['doctor', '--online'], { BATON_CODEX: fakeCodex('gpt-6-astra') });
  assert.equal(same.code, 0, same.out + same.err);
  assert.match(same.out, /ok\s+codex doctor: effective model gpt-6-astra/);

  const other = baton(project, ['doctor', '--online'], { BATON_CODEX: fakeCodex('gpt-4') });
  assert.equal(other.code, 1);
  assert.match(other.out, /fail\s+codex doctor: effective model gpt-4, config\.toml says gpt-6-astra/);

  const missing = baton(project, ['doctor', '--online'], { BATON_CODEX: path.join(project, 'no-such-codex') });
  assert.equal(missing.code, 0, missing.out + missing.err);
  assert.match(missing.out, /unverified\s+codex doctor/);
});
