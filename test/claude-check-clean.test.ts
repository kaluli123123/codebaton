import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { stringify } from 'yaml';
import { runClaudeDoctor, inspectClaudeFrontmatter } from '../src/check/claude.ts';
import { runClaudeClean } from '../src/cli/claude-clean.ts';
import { renderClaudeArtifacts } from '../src/generate/claude.ts';
import { applyInstall, planInstall, sha256 } from '../src/generate/install.ts';
import { resolveClaudePaths, readClaudeBaseline, writeClaudeFingerprint } from '../src/platform/claude.ts';
import { ROLE_NAMES } from '../src/profile/types.ts';
import type { ClaudeConfig } from '../src/profile/claude.ts';
import { testEnvironment } from './environment.ts';

function fixture(fixed = false) {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'baton-claude-check-'));
  const paths = resolveClaudePaths(dir, false);
  const config: ClaudeConfig = { mode: fixed ? 'fixed' : 'auto', profile: 'native',
    ...(fixed ? { roles: Object.fromEntries(ROLE_NAMES.map((r) => [r, { model: 'claude-test-1', effort: 'medium' }])) } : {}) };
  mkdirSync(paths.batonDir, { recursive: true });
  writeFileSync(paths.configFile, stringify({ mode: 'fixed', profile: 'pro', platforms: { claude: config } }));
  writeFileSync(path.join(dir, 'CLAUDE.md'), '# Existing rules\n');
  const artifacts = renderClaudeArtifacts(config, paths.layout);
  const baseline = applyInstall(planInstall(artifacts, {}), {});
  writeClaudeFingerprint(paths, baseline, { codebaton: 'test', profile: 'native' }, null);
  const lines: string[] = [];
  return { dir, paths, config, artifacts, baseline, lines, out: (s: string) => lines.push(s) };
}
function doctor(f: ReturnType<typeof fixture>) { return runClaudeDoctor({ cwd: f.dir, global: false, out: f.out }); }
function clean(f: ReturnType<typeof fixture>, dryRun = false) {
  return runClaudeClean({ cwd: f.dir, global: false, yes: true, dryRun, version: 'test', out: f.out });
}

test('Claude doctor checks actual frontmatter and explicitly leaves runtime/root unverified', () => {
  const f = fixture();
  assert.equal(doctor(f), 0, f.lines.join('\n'));
  assert.match(f.lines.join('\n'), /unverified\s+runtime/);
  assert.match(f.lines.join('\n'), /unverified\s+root/);
  assert.match(f.lines.join('\n'), /inherit \/ inherited effort/);
  const role = f.artifacts[0]!;
  writeFileSync(role.path, role.content.replace('model: inherit', 'model: inherit\neffort: ultra'));
  assert.equal(doctor(f), 1);
});

test('Claude Auto drift warns; Fixed body drift fails even with valid declarations', () => {
  for (const fixed of [false, true]) {
    const f = fixture(fixed);
    const file = f.artifacts[0]!.path;
    writeFileSync(file, readFileSync(file, 'utf8') + '\nLocal instruction.\n');
    assert.equal(doctor(f), fixed ? 1 : 0, f.lines.join('\n'));
    assert.match(f.lines.join('\n'), fixed ? /fail\s+baseline/ : /warn\s+baseline/);
  }
});

test('Claude Fixed compares YAML declarations with files even when baseline still matches', () => {
  const f = fixture(true);
  const text = readFileSync(f.paths.configFile, 'utf8');
  writeFileSync(f.paths.configFile, text.replaceAll('claude-test-1', 'claude-test-2'));
  assert.equal(doctor(f), 1);
  assert.match(f.lines.join('\n'), /fail\s+declaration/);
});

test('Claude clean preserves Codex files/state and exact shared-file outside bytes despite broken YAML', async () => {
  const f = fixture();
  const other = [path.join(f.dir, '.codex', 'agents', 'worker.toml'), path.join(f.dir, '.baton', 'fingerprint.json'),
    path.join(f.dir, 'AGENTS.md')];
  for (const file of other) { mkdirSync(path.dirname(file), { recursive: true }); writeFileSync(file, 'Codex owned bytes\n'); }
  const shared = path.join(f.dir, 'CLAUDE.md');
  const before = '# Existing rules\n\n';
  writeFileSync(shared, readFileSync(shared, 'utf8') + '\n# Outside after\n');
  writeFileSync(f.paths.configFile, 'invalid: [');
  assert.equal(await clean(f), 0);
  for (const file of other) assert.equal(readFileSync(file, 'utf8'), 'Codex owned bytes\n');
  assert.equal(readFileSync(shared, 'utf8'), before + '\n# Outside after\n');
  assert.equal(readFileSync(f.paths.configFile, 'utf8'), 'invalid: [');
  assert.equal(existsSync(f.paths.fingerprintFile), false);
});

test('Claude clean keeps edited files and retains their ownership hash', async () => {
  const f = fixture();
  const role = f.artifacts[0]!;
  writeFileSync(role.path, role.content + '\nEdited.\n');
  await clean(f);
  assert.equal(readFileSync(role.path, 'utf8'), role.content + '\nEdited.\n');
  assert.deepEqual(Object.keys(readClaudeBaseline(f.paths)), [role.path]);
});

test('Claude clean rejects foreign fingerprints and never follows malicious ownership paths', async () => {
  for (const mutation of ['tag', 'path']) {
    const f = fixture();
    const fp = JSON.parse(readFileSync(f.paths.fingerprintFile, 'utf8'));
    if (mutation === 'tag') fp.platform = 'codex';
    else fp.artifacts['.codex/config.toml'] = { sha256: sha256('unrelated') };
    writeFileSync(f.paths.fingerprintFile, JSON.stringify(fp));
    await assert.rejects(clean(f), /fingerprint|Unsafe/);
    assert.ok(existsSync(f.artifacts[0]!.path));
  }
});

test('Claude clean dry-run and symlinks preserve files', async () => {
  const f = fixture();
  const before = readFileSync(f.paths.fingerprintFile, 'utf8');
  await clean(f, true);
  assert.equal(readFileSync(f.paths.fingerprintFile, 'utf8'), before);
  for (const role of f.artifacts) assert.ok(existsSync(role.path));
  const external = path.join(f.dir, 'outside.md');
  writeFileSync(external, 'outside');
  const link = path.join(f.dir, '.claude', 'agents', 'unowned.md');
  symlinkSync(external, link);
  await clean(f);
  assert.equal(readFileSync(external, 'utf8'), 'outside');
  assert.ok(existsSync(link));
});

test('Claude cleanup never acquires ownership of identical preexisting content', async () => {
  const f = fixture();
  const file = f.artifacts[0]!.path;
  const baseline = readClaudeBaseline(f.paths);
  delete baseline[file];
  writeClaudeFingerprint(f.paths, baseline, { codebaton: 'test', profile: 'native' }, readFileSync(f.paths.fingerprintFile, 'utf8'));
  await clean(f);
  assert.ok(existsSync(file));
});

test('Claude frontmatter rejects missing body, duplicate fields and nonmapping YAML', () => {
  for (const text of ['---\nname: a\n---\n', '---\nname: a\nname: b\n---\nbody', '---\n- item\n---\nbody']) {
    assert.throws(() => inspectClaudeFrontmatter(text));
  }
});


test('Claude runtime flags reject before Codex process launch or filesystem inspection', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'baton-claude-runtime-flags-'));
  const marker = path.join(dir, 'called');
  const fakeCodex = path.join(dir, 'fake-codex');
  writeFileSync(fakeCodex, `#!${process.execPath}
require('node:fs').writeFileSync(${JSON.stringify(marker)}, 'called');
`);
  chmodSync(fakeCodex, 0o700);
  const cli = path.join(import.meta.dirname, '..', 'src', 'cli', 'main.ts');
  for (const args of [['doctor', '--online'], ['doctor', '--fixed'], ['doctor', '--sessions-dir', '/not-a-session-directory'], ['usage']]) {
    const result = spawnSync(process.execPath, [cli, '--platform', 'claude', ...args], {
      cwd: dir, encoding: 'utf8', env: testEnvironment(dir, { BATON_CODEX: fakeCodex, CLAUDE_CONFIG_DIR: '/must-not-be-resolved' }),
    });
    assert.equal(result.status, 2, result.stderr);
    assert.match(result.stderr, args[0] === 'usage' ? /requires an explicit --sessions-dir/ : /not implemented/);
    assert.equal(existsSync(marker), false);
    assert.equal(existsSync(path.join(dir, '.baton')), false);
  }
});


test('Claude global install/doctor/clean stay within fake home and ignore CODEX_HOME', () => {
  const home = mkdtempSync(path.join(os.tmpdir(), 'baton-claude-global-home-'));
  const cwd = mkdtempSync(path.join(os.tmpdir(), 'baton-claude-global-project-'));
  const codexHome = mkdtempSync(path.join(os.tmpdir(), 'baton-claude-other-codex-'));
  const sentinel = path.join(codexHome, 'config.toml');
  writeFileSync(sentinel, 'untouched Codex');
  const cli = path.join(import.meta.dirname, '..', 'src', 'cli', 'main.ts');
  const invoke = (...args: string[]) => spawnSync(process.execPath, [cli, '--platform', 'claude', ...args], {
    cwd, encoding: 'utf8', env: testEnvironment(cwd, { HOME: home, CODEX_HOME: codexHome, CLAUDE_CONFIG_DIR: '' }),
  });
  let result = invoke('init', '--global', '--yes');
  assert.equal(result.status, 0, result.stderr);
  assert.ok(existsSync(path.join(home, '.claude', 'agents', 'worker.md')));
  assert.equal(existsSync(path.join(cwd, '.claude')), false);
  assert.equal(existsSync(path.join(home, 'CLAUDE.md')), false);
  assert.equal(existsSync(path.join(home, '.claude', 'settings.json')), false);
  result = invoke('doctor', '--global');
  assert.equal(result.status, 0, result.stdout + result.stderr);
  result = invoke('clean', '--global', '--yes');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(existsSync(path.join(home, '.claude', 'agents', 'worker.md')), false);
  assert.ok(existsSync(path.join(home, '.baton', 'baton.yaml')));
  assert.equal(readFileSync(sentinel, 'utf8'), 'untouched Codex');
});


test('Claude doctor distinguishes omitted model from explicit inherit', () => {
  const f = fixture();
  const role = f.artifacts[0]!;
  writeFileSync(role.path, role.content.replace('model: inherit\n', ''));
  assert.equal(doctor(f), 0, f.lines.join('\n'));
  assert.match(f.lines.join('\n'), /warn\s+declaration explorer/);
  assert.match(f.lines.join('\n'), /unspecified \(native defaults\)/);
});
