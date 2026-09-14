import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyOverrides, parseBatonConfig, renderBatonConfig } from '../src/profile/config.ts';
import { PRO } from '../src/profile/pro.ts';
import { BatonError } from '../src/profile/types.ts';

test('baton.yaml written by init parses back to the same settings', () => {
  const text = renderBatonConfig({ mode: 'fixed', profile: 'pro' });
  assert.deepEqual(parseBatonConfig(text), { mode: 'fixed', profile: 'pro' });
});

test('baton.yaml with a bad mode is rejected', () => {
  assert.throws(() => parseBatonConfig('mode: sometimes\nprofile: pro\n'), BatonError);
});

test('a role override changes only that role', () => {
  const out = applyOverrides(PRO, {
    mode: 'fixed',
    profile: 'pro',
    roles: { reviewer: { model_reasoning_effort: 'high' }, root: { model: 'gpt-5.6-luna' } },
  });
  const reviewer = out.roles.find((r) => r.name === 'reviewer')!;
  assert.equal(reviewer.effort, 'high');
  assert.equal(reviewer.model, 'gpt-6-astra');
  assert.equal(out.root.model, 'gpt-5.6-luna');
  assert.equal(out.root.effort, 'medium');
  assert.deepEqual(
    out.roles.filter((r) => r.name !== 'reviewer'),
    PRO.roles.filter((r) => r.name !== 'reviewer'),
  );
  assert.equal(PRO.roles.find((r) => r.name === 'reviewer')!.effort, 'low', 'built-in profile must not be mutated');
});

test('overrides with an unknown role, effort or sandbox are rejected', () => {
  const base = { mode: 'fixed' as const, profile: 'pro' };
  assert.throws(() => applyOverrides(PRO, { ...base, roles: { janitor: { model: 'x' } } }), /unknown role "janitor"/);
  assert.throws(() => applyOverrides(PRO, { ...base, roles: { worker: { model_reasoning_effort: 'turbo' } } }), /reasoning effort/);
  assert.throws(() => applyOverrides(PRO, { ...base, roles: { worker: { sandbox_mode: 'danger-full-access' } } }), /sandbox/);
  assert.throws(() => applyOverrides(PRO, { ...base, roles: { root: { sandbox_mode: 'read-only' } } }), /config\.toml/);
});
