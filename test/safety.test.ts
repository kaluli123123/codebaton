import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, symlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { runInit } from '../src/cli/init.ts';
import { runClean } from '../src/cli/clean.ts';
import { applyClean, planClean } from '../src/generate/clean.ts';
import { readBaseline, writeFingerprint } from '../src/generate/fingerprint.ts';
import { applyInstall, planInstall, sectionOf, sha256 } from '../src/generate/install.ts';
import { SECTION_BEGIN, SECTION_END, type Artifact } from '../src/generate/render.ts';
import { assertSafePath, atomicWrite, inspectPath } from '../src/generate/safety.ts';

const tmp = () => realpathSync(mkdtempSync(path.join(os.tmpdir(), 'baton-safety-')));
const options = (cwd: string) => ({ cwd, global: false, yes: true, dryRun: false, version: '0.1.0', out: (_line: string) => {} });
const artifact = (file: string, content = 'ours\n'): Artifact => ({ path: file, content, kind: 'file' });

function fingerprint(project: string, artifacts: Record<string, { sha256: string }>): string {
  const file = path.join(project, '.baton', 'fingerprint.json');
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify({ codebaton: '0.1.0', profile: 'pro', generatedAt: '2026-09-14T00:00:00Z', artifacts }));
  return file;
}

test('ancestor links are never traversed for install, state files, or cleanup', async () => {
  const project = tmp();
  const outside = tmp();
  symlinkSync(outside, path.join(project, '.codex'));
  const target = artifact(path.join(project, '.codex', 'agents', 'worker.toml'));
  assert.equal(inspectPath(target.path).kind, 'unsafe');
  assert.throws(() => assertSafePath(target.path), /Unsafe path/);
  const steps = planInstall([target], {});
  assert.equal(steps[0]!.action, 'skip-unsafe');
  applyInstall(steps, {});
  assert.equal(existsSync(path.join(outside, 'agents')), false);
  fingerprint(project, { '.codex/agents/worker.toml': { sha256: sha256('ours\n') } });
  mkdirSync(path.join(outside, 'agents'));
  writeFileSync(path.join(outside, 'agents', 'worker.toml'), 'ours\n');
  await runClean(options(project));
  assert.equal(readFileSync(path.join(outside, 'agents', 'worker.toml'), 'utf8'), 'ours\n');

  const stateProject = tmp();
  symlinkSync(outside, path.join(stateProject, '.baton'));
  await assert.rejects(runInit({ ...options(stateProject), profile: 'pro' }), /Unsafe path/);
  assert.equal(existsSync(path.join(stateProject, '.codex')), false);
});

test('fingerprint leaf links fail before init writes any artifact', async () => {
  const project = tmp();
  const victim = path.join(tmp(), 'victim.json');
  writeFileSync(victim, 'original');
  mkdirSync(path.join(project, '.baton'));
  symlinkSync(victim, path.join(project, '.baton', 'fingerprint.json'));
  await assert.rejects(runInit({ ...options(project), profile: 'pro' }), /Unsafe path/);
  assert.equal(readFileSync(victim, 'utf8'), 'original');
  assert.equal(existsSync(path.join(project, '.codex')), false);
});

test('preview changes and newly inserted links are refused before writes', () => {
  const project = tmp();
  const a = artifact(path.join(project, 'a'));
  const b = artifact(path.join(project, 'b'));
  writeFileSync(b.path, 'before');
  const steps = planInstall([a, { ...b, content: 'after' }], { [b.path]: sha256('before') });
  writeFileSync(b.path, 'user edit');
  assert.throws(() => applyInstall(steps, {}), /Changed since preview/);
  assert.equal(existsSync(a.path), false, 'preflight prevents the first write');
  assert.equal(readFileSync(b.path, 'utf8'), 'user edit');
  const create = planInstall([a], {});
  symlinkSync(b.path, a.path);
  assert.throws(() => applyInstall(create, {}), /Unsafe path/);
  assert.equal(readFileSync(b.path, 'utf8'), 'user edit');
});

test('identical preexisting files and sections are not adopted as owned', () => {
  const project = tmp();
  const file = artifact(path.join(project, 'a'));
  const section: Artifact = { path: path.join(project, 'AGENTS.md'), kind: 'section', content: `${SECTION_BEGIN}\nours\n${SECTION_END}\n` };
  writeFileSync(file.path, file.content);
  writeFileSync(section.path, section.content);
  const baseline = applyInstall(planInstall([file, section], {}), {});
  assert.deepEqual(baseline, {});
  assert.deepEqual(planClean([file, section], baseline), []);
});

test('fingerprints reject traversal, absolute targets, unowned targets, bad schema and hashes', () => {
  const project = tmp();
  const victim = path.join(tmp(), 'victim');
  writeFileSync(victim, 'valuable');
  for (const rel of ['../victim', victim, '.codex/agents/other.toml', '.codex/../AGENTS.md']) {
    const file = fingerprint(project, { [rel]: { sha256: sha256('valuable') } });
    assert.throws(() => readBaseline(file, project), /Unsafe fingerprint/);
  }
  const badHash = fingerprint(project, { 'AGENTS.md': { sha256: 'not-a-hash' } });
  assert.throws(() => readBaseline(badHash, project), /Invalid fingerprint hash/);
  writeFileSync(badHash, '{');
  assert.throws(() => readBaseline(badHash, project), /Invalid fingerprint JSON/);
  writeFileSync(badHash, '{}');
  assert.throws(() => readBaseline(badHash, project), /Invalid fingerprint schema/);
  assert.equal(readFileSync(victim, 'utf8'), 'valuable');
});

test('explicit external CODEX_HOME targets require an exact allowlist', () => {
  const project = tmp();
  const file = path.join(project, '.baton', 'fingerprint.json');
  const external = path.join(tmp(), 'agents', 'worker.toml');
  writeFingerprint(file, project, { [external]: sha256('ours') }, { codebaton: '0.1.0', profile: 'pro' });
  assert.throws(() => readBaseline(file, project), /Unsafe fingerprint/);
  assert.deepEqual(readBaseline(file, project, [external]), { [external]: sha256('ours') });
});

test('ambiguous markers fail closed and outside bytes survive cleanup exactly', () => {
  for (const text of [SECTION_BEGIN, SECTION_END, SECTION_END + SECTION_BEGIN, SECTION_BEGIN + SECTION_BEGIN + SECTION_END, SECTION_BEGIN + SECTION_END + SECTION_END]) {
    assert.throws(() => sectionOf(text), /Ambiguous/);
  }
  const project = tmp();
  const section = `${SECTION_BEGIN}\nours\n${SECTION_END}\n`;
  const file: Artifact = { path: path.join(project, 'AGENTS.md'), kind: 'section', content: section };
  const before = '# Rules\n\n  \n';
  const after = '\nTrailing user bytes  \n';
  writeFileSync(file.path, before + section + after);
  const baseline = { [file.path]: sha256(section) };
  applyClean(planClean([file], baseline), baseline);
  assert.equal(readFileSync(file.path, 'utf8'), before + after);
});

test('clean refuses malicious fingerprint before deleting any known artifact', async () => {
  const project = tmp();
  await runInit({ ...options(project), profile: 'pro' });
  const file = path.join(project, '.baton', 'fingerprint.json');
  const fp = JSON.parse(readFileSync(file, 'utf8'));
  fp.artifacts['../victim'] = { sha256: sha256('valuable') };
  writeFileSync(file, JSON.stringify(fp));
  await assert.rejects(runClean(options(project)), /Unsafe fingerprint/);
  assert.ok(existsSync(path.join(project, '.codex', 'agents', 'worker.toml')));
});

test('clean rechecks preview and leaves unrelated files and nonempty directories', async () => {
  const project = tmp();
  const file = artifact(path.join(project, 'owned'));
  writeFileSync(file.path, file.content);
  const baseline = { [file.path]: sha256(file.content) };
  const steps = planClean([file], baseline);
  writeFileSync(file.path, 'edited after preview');
  assert.throws(() => applyClean(steps, baseline), /Changed since preview/);
  assert.ok(existsSync(file.path));
  await runInit({ ...options(project), profile: 'pro' });
  const unrelated = path.join(project, '.agents', 'mine.txt');
  writeFileSync(unrelated, 'user content');
  await runClean(options(project));
  assert.equal(readFileSync(unrelated, 'utf8'), 'user content');
  assert.ok(existsSync(path.join(project, '.baton', 'baton.yaml')));
});

test('atomic writes refuse stale content and ancestor substitutions', () => {
  const project = tmp();
  const file = path.join(project, 'file');
  atomicWrite(file, 'first', null);
  atomicWrite(file, 'second', 'first');
  assert.throws(() => atomicWrite(file, 'bad', 'first'), /Changed since preview/);
  const nested = path.join(project, 'nested');
  mkdirSync(nested);
  writeFileSync(path.join(nested, 'file'), 'owned');
  renameSync(nested, nested + '-old');
  symlinkSync(nested + '-old', nested);
  assert.throws(() => atomicWrite(path.join(nested, 'file'), 'bad', 'owned'), /Unsafe path/);
  assert.equal(readFileSync(path.join(nested + '-old', 'file'), 'utf8'), 'owned');
});
