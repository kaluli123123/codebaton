import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { parse } from 'yaml';
import { baton, tmpProject } from './helpers.ts';

function snapshot(root: string, platform: 'codex' | 'claude'): Record<string, string> {
  const result: Record<string, string> = {};
  const roots = platform === 'codex' ? ['.codex', '.agents', 'AGENTS.md', '.baton/fingerprint.json'] : ['.claude', 'CLAUDE.md', '.baton/fingerprints/claude.json'];
  function visit(relative: string) {
    const absolute = path.join(root, relative);
    if (!existsSync(absolute)) return;
    if (relative.endsWith('.md') || relative.endsWith('.toml') || relative.endsWith('.json')) {
      result[relative] = readFileSync(absolute, 'utf8'); return;
    }
    for (const child of readdirSync(absolute)) visit(path.join(relative, child));
  }
  for (const relative of roots) visit(relative);
  return result;
}
function init(project: string, platform: 'codex' | 'claude') {
  const result = baton(project, ['init', '--platform', platform, ...(platform === 'codex' ? ['--profile', 'pro'] : []), '--yes']);
  assert.equal(result.code, 0, result.out + result.err);
}

for (const first of ['codex', 'claude'] as const) {
  test(`real CLI coexistence preserves ${first} through other-platform init and clean`, () => {
    const project = tmpProject();
    const second = first === 'codex' ? 'claude' : 'codex';
    init(project, first);
    const before = snapshot(project, first);
    assert.ok(Object.keys(before).length > 0);
    const firstConfig = parse(readFileSync(path.join(project, '.baton/baton.yaml'), 'utf8'));
    init(project, second);
    assert.deepEqual(snapshot(project, first), before);
    const configFile = path.join(project, '.baton/baton.yaml');
    const combinedText = readFileSync(configFile, 'utf8');
    const combined = parse(combinedText);
    if (first === 'codex') {
      assert.equal(combined.mode, firstConfig.mode); assert.equal(combined.profile, firstConfig.profile);
    } else assert.deepEqual(combined.platforms.claude, firstConfig.platforms.claude);
    for (const platform of [first, second]) {
      const doctor = baton(project, ['doctor', '--platform', platform]);
      assert.equal(doctor.code, 0, doctor.out + doctor.err);
      init(project, platform);
      assert.equal(readFileSync(configFile, 'utf8'), combinedText);
    }
    assert.deepEqual(snapshot(project, first), before);
    const clean = baton(project, ['clean', '--platform', second, '--yes']);
    assert.equal(clean.code, 0, clean.out + clean.err);
    assert.deepEqual(snapshot(project, first), before);
    assert.equal(readFileSync(configFile, 'utf8'), combinedText);
    assert.equal(baton(project, ['doctor', '--platform', first]).code, 0);
  });
}

test('Claude dry-run never changes existing Codex files or shared settings', () => {
  const project = tmpProject(); init(project, 'codex');
  const before = snapshot(project, 'codex');
  const config = readFileSync(path.join(project, '.baton/baton.yaml'), 'utf8');
  const dry = baton(project, ['init', '--platform', 'claude', '--dry-run']);
  assert.equal(dry.code, 0, dry.err);
  assert.equal(existsSync(path.join(project, '.claude')), false);
  assert.equal(readFileSync(path.join(project, '.baton/baton.yaml'), 'utf8'), config);
  assert.deepEqual(snapshot(project, 'codex'), before);
});

test('unknown platform, Codex profile on Claude and unsafe custom Claude home fail without writes', () => {
  const project = tmpProject();
  for (const args of [['init', '--platform', 'other', '--yes'], ['init', '--platform', 'claude', '--profile', 'pro', '--yes']]) {
    assert.notEqual(baton(project, args).code, 0);
    assert.equal(existsSync(path.join(project, '.baton')), false);
  }
  const custom = baton(project, ['init', '--platform', 'claude', '--yes'], { CLAUDE_CONFIG_DIR: path.join(project, 'custom') });
  assert.notEqual(custom.code, 0); assert.match(custom.err, /CLAUDE_CONFIG_DIR/);
  assert.equal(existsSync(path.join(project, '.baton')), false);
});

test('Claude global paths ignore CODEX_HOME and leave settings and Codex artifacts untouched', () => {
  const project = tmpProject(); const home = tmpProject(); const externalCodex = tmpProject();
  mkdirSync(path.join(home, '.claude'), { recursive: true });
  const settings = path.join(home, '.claude/settings.json'); writeFileSync(settings, '{"model":"user-choice"}\n');
  const env = { HOME: home, CODEX_HOME: externalCodex, CLAUDE_CONFIG_DIR: '' };
  const result = baton(project, ['init', '--platform', 'claude', '--global', '--yes'], env);
  assert.equal(result.code, 0, result.out + result.err);
  assert.ok(existsSync(path.join(home, '.claude/agents/worker.md')));
  assert.equal(existsSync(path.join(home, 'CLAUDE.md')), false);
  assert.equal(existsSync(path.join(project, '.claude')), false);
  assert.deepEqual(readdirSync(externalCodex), []);
  assert.equal(readFileSync(settings, 'utf8'), '{"model":"user-choice"}\n');
  assert.equal(baton(project, ['doctor', '--platform', 'claude', '--global'], env).code, 0);
  assert.equal(baton(project, ['clean', '--platform', 'claude', '--global', '--yes'], env).code, 0);
  assert.equal(readFileSync(settings, 'utf8'), '{"model":"user-choice"}\n');
});
