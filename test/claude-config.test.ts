import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parse } from 'yaml';
import { addClaudeConfig, addCodexConfig, getClaudeConfig, getCodexConfig, parseBatonDocument } from '../src/profile/document.ts';
import { parseClaudeConfig, resolveClaudeRoles, type ClaudeConfig } from '../src/profile/claude.ts';
import { ROLE_NAMES } from '../src/profile/types.ts';
const native: ClaudeConfig = { mode: 'auto', profile: 'native' };

test('shared config supports both installation orders without cross-platform overrides', () => {
  const legacy = '# Keep this comment\nmode: fixed\nprofile: pro\nroles:\n  reviewer:\n    model: gpt-custom\n';
  const both = addClaudeConfig(legacy, native);
  assert.deepEqual(getCodexConfig(both), getCodexConfig(legacy));
  assert.deepEqual(getClaudeConfig(both), native);
  assert.match(both, /Keep this comment/);
  assert.equal(addClaudeConfig(both, native), both);
  const claudeOnly = addClaudeConfig(null, native);
  assert.equal(getCodexConfig(claudeOnly), null);
  const reverse = addCodexConfig(claudeOnly, { mode: 'fixed', profile: 'pro' });
  assert.deepEqual(getClaudeConfig(reverse), native);
  assert.deepEqual(getCodexConfig(reverse), { mode: 'fixed', profile: 'pro' });
  assert.equal(addCodexConfig(reverse, { mode: 'fixed', profile: 'pro' }), reverse);
});

test('document rejects malformed envelopes and duplicate keys but scopes role validation', () => {
  for (const text of ['[]', 'platforms: null', 'platforms: []', 'platforms: {codex: {}}', 'platforms: {unknown: {}}', 'mode: auto\nmode: fixed']) {
    assert.throws(() => parseBatonDocument(text));
  }
  const text = 'mode: nonsense\nprofile: pro\nplatforms:\n  claude:\n    mode: auto\n    profile: native\n';
  assert.deepEqual(getClaudeConfig(text), native);
  assert.throws(() => getCodexConfig(text));
  assert.throws(() => getClaudeConfig('platforms: {claude: null}'));
  assert.equal(getClaudeConfig('mode: fixed\nprofile: pro'), null);
});

test('Claude native roles inherit model and effort without mapping Codex pins', () => {
  const roles = resolveClaudeRoles(native);
  assert.equal(roles.length, 5);
  for (const role of roles) { assert.equal(role.model, 'inherit'); assert.equal(role.effort, undefined); }
  const override = resolveClaudeRoles({ ...native, roles: { reviewer: { model: 'claude-example-1', effort: 'low' } } });
  assert.equal(override.find((r) => r.name === 'reviewer')!.model, 'claude-example-1');
  assert.equal(override.find((r) => r.name === 'worker')!.model, 'inherit');
});

test('Claude config rejects unsupported fields, effort and profiles', () => {
  for (const value of [
    { ...native, profile: 'pro' }, { ...native, roles: { root: { model: 'opus' } } },
    { ...native, roles: { worker: { model_reasoning_effort: 'high' } } },
    { ...native, roles: { worker: { effort: 'ultra' } } },
    { ...native, roles: { worker: { sandbox_mode: 'read-only' } } },
    { ...native, roles: [] }, { ...native, roles: { worker: null } },
  ]) assert.throws(() => parseClaudeConfig(value));
});

test('Claude fixed requires all explicit model IDs and efforts', () => {
  assert.throws(() => parseClaudeConfig({ mode: 'fixed', profile: 'native' }));
  const roles = Object.fromEntries(ROLE_NAMES.map((name) => [name, { model: 'claude-example-1', effort: 'medium' }]));
  const pinned = parseClaudeConfig({ mode: 'fixed', profile: 'native', roles });
  assert.equal(resolveClaudeRoles(pinned).length, 5);
  for (const model of ['inherit', 'opus', 'sonnet', 'haiku', 'fable', 'claude-example-latest', 'gpt-6-astra']) {
    assert.throws(() => parseClaudeConfig({ ...pinned, roles: { ...roles, reviewer: { model, effort: 'low' } } }));
  }
  const merged = addClaudeConfig('mode: fixed\nprofile: pro\n', pinned);
  assert.deepEqual(getClaudeConfig(merged), pinned);
  assert.equal(parse(merged).profile, 'pro');
});


test('shared document rejects typos and malformed scope shapes before either platform writes', () => {
  for (const text of ['typo: true', 'mode: fixed', 'profile: pro', 'roles: {}', 'mode: auto\nprofile: pro\nplatforms: {claude: null}']) {
    assert.throws(() => parseBatonDocument(text));
  }
  for (const roles of [{ worker: { model_provider: 'other' } }, { typo: {} }, { worker: null }, { worker: { effort: 'high' } }]) {
    const text = JSON.stringify({ mode: 'auto', profile: 'pro', roles, platforms: { claude: native } });
    assert.deepEqual(getClaudeConfig(text), native, 'unselected Codex role semantics stay isolated');
    assert.throws(() => getCodexConfig(text));
  }
});
