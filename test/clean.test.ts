import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { baton, tmpProject } from './helpers.ts';

function install(project: string): void {
  writeFileSync(path.join(project, 'AGENTS.md'), '# Project rules\n');
  const r = baton(project, ['init', '--profile', 'pro', '--yes']);
  assert.equal(r.code, 0, r.err);
}

test('clean deletes only what still matches the baseline and strips the AGENTS.md section', () => {
  const project = tmpProject();
  install(project);
  const reviewer = path.join(project, '.codex', 'agents', 'reviewer.toml');
  writeFileSync(reviewer, 'name = "reviewer"\nmodel = "mine"\n');

  const dry = baton(project, ['clean', '--dry-run']);
  assert.equal(dry.code, 0, dry.err);
  assert.match(dry.out, /delete\s+\.codex\/agents\/worker\.toml/);
  assert.match(dry.out, /keep\s+\.codex\/agents\/reviewer\.toml/);
  assert.ok(existsSync(path.join(project, '.codex', 'agents', 'worker.toml')));

  const refused = baton(project, ['clean']);
  assert.equal(refused.code, 1);
  assert.match(refused.err, /--yes/);
  assert.ok(existsSync(path.join(project, '.codex', 'agents', 'worker.toml')));

  const r = baton(project, ['clean', '--yes']);
  assert.equal(r.code, 0, r.err);
  assert.equal(existsSync(path.join(project, '.codex', 'agents', 'worker.toml')), false);
  assert.equal(existsSync(path.join(project, '.codex', 'config.toml')), false);
  assert.equal(existsSync(path.join(project, '.agents')), false, 'empty skill directories are removed');
  assert.equal(readFileSync(reviewer, 'utf8'), 'name = "reviewer"\nmodel = "mine"\n');
  assert.equal(readFileSync(path.join(project, 'AGENTS.md'), 'utf8'), '# Project rules\n\n', 'outside separator bytes are preserved');
  assert.ok(existsSync(path.join(project, '.baton', 'baton.yaml')));
  const fingerprint = JSON.parse(readFileSync(path.join(project, '.baton', 'fingerprint.json'), 'utf8'));
  assert.deepEqual(Object.keys(fingerprint.artifacts), ['.codex/agents/reviewer.toml']);
});

test('clean keeps an AGENTS.md whose CodeBaton section was edited, and removes an empty fingerprint', () => {
  const project = tmpProject();
  install(project);
  const agents = path.join(project, 'AGENTS.md');
  const edited = readFileSync(agents, 'utf8').replace('<!-- baton:end -->', 'my extra rule\n<!-- baton:end -->');
  writeFileSync(agents, edited);

  const r = baton(project, ['clean', '--yes']);
  assert.equal(r.code, 0, r.err);
  assert.match(r.out, /keep\s+AGENTS\.md/);
  assert.equal(readFileSync(agents, 'utf8'), edited);
  assert.ok(existsSync(path.join(project, '.baton', 'fingerprint.json')), 'the kept section stays recorded');

  writeFileSync(agents, '# Project rules\n');
  const again = baton(project, ['clean', '--yes']);
  assert.equal(again.code, 0, again.err);
  assert.equal(existsSync(path.join(project, '.baton', 'fingerprint.json')), false);
  assert.ok(existsSync(path.join(project, '.baton', 'baton.yaml')));
});
