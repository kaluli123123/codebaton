import assert from 'node:assert/strict';
import { test } from 'node:test';
import path from 'node:path';
import { parse } from 'yaml';
import { renderClaudeArtifacts } from '../src/generate/claude.ts';
import { sectionOf } from '../src/generate/install.ts';
import type { ClaudeConfig } from '../src/profile/claude.ts';
const native: ClaudeConfig = { mode: 'auto', profile: 'native' };
const layout = { claudeDir: '/tmp/project/.claude', projectDir: '/tmp/project' };

test('Claude renderer emits five native roles, native skill and shared instruction block', () => {
  const artifacts = renderClaudeArtifacts(native, layout);
  assert.equal(artifacts.length, 7);
  for (const artifact of artifacts) {
    assert.doesNotMatch(artifact.content, /gpt-6|gpt-5|spawn_agent|sandbox_mode|\.codex/);
    assert.doesNotMatch(artifact.path, /settings\.json|AGENTS\.md|root\.md|config\.toml/);
  }
  const roles = artifacts.filter((a) => a.path.includes('/agents/'));
  for (const artifact of roles) {
    const parts = artifact.content.split('---\n');
    const data = parse(parts[1]!);
    assert.equal(data.name, path.basename(artifact.path, '.md'));
    assert.equal(data.model, 'inherit');
    assert.equal(data.effort, undefined);
    assert.ok(data.description.length);
    assert.ok(parts[2]!.trim());
    if (['worker', 'tester'].includes(data.name)) assert.equal(data.tools, undefined);
    else { assert.ok(data.tools.includes('Read')); assert.ok(!data.tools.includes('Bash')); assert.ok(!data.tools.includes('Write')); }
  }
  assert.ok(artifacts.some((a) => a.path.endsWith('/.claude/skills/baton-orchestrator/SKILL.md')));
  assert.ok(sectionOf(artifacts.find((a) => a.kind === 'section')!.content));
});

test('Claude renderer uses explicit effort only when supplied; global omits shared section', () => {
  const artifacts = renderClaudeArtifacts({ ...native, roles: { reviewer: { model: 'claude-example-1', effort: 'xhigh' } } }, { ...layout, projectDir: null });
  assert.equal(artifacts.length, 6);
  const reviewer = artifacts.find((a) => a.path.endsWith('/agents/reviewer.md'))!;
  const data = parse(reviewer.content.split('---\n')[1]!);
  assert.equal(data.model, 'claude-example-1'); assert.equal(data.effort, 'xhigh');
  assert.ok(artifacts.every((a) => a.kind === 'file'));
});
