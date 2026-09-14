import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parse } from 'smol-toml';
import { renderConfigToml, renderRoleToml } from '../src/generate/toml.ts';
import { PRO } from '../src/profile/pro.ts';
import type { RoleSpec } from '../src/profile/types.ts';

const role: RoleSpec = {
  name: 'reviewer',
  description: 'Says "no" politely; costs 5\\6 of a worker.',
  model: 'gpt-6-astra',
  effort: 'low',
  sandbox: 'read-only',
};

test('role file round-trips every field through a TOML parser', () => {
  const instructions = 'Line one.\n\nQuote: """three""" and a backslash \\ here.\n- bullet\n';
  const parsed = parse(renderRoleToml(role, instructions, 'pro'));
  assert.deepEqual(parsed, {
    name: 'reviewer',
    description: role.description,
    model: 'gpt-6-astra',
    model_reasoning_effort: 'low',
    sandbox_mode: 'read-only',
    developer_instructions: instructions,
  });
});

test('role file instructions end with exactly one newline even when the template has none', () => {
  const parsed = parse(renderRoleToml(role, 'no trailing newline', 'pro'));
  assert.equal(parsed.developer_instructions, 'no trailing newline\n');
});

test('config.toml pins the root and the [agents] defaults and nothing else', () => {
  const parsed = parse(renderConfigToml(PRO));
  assert.deepEqual(parsed, {
    model: 'gpt-6-astra',
    model_reasoning_effort: 'medium',
    agents: {
      max_concurrent_threads_per_session: 4,
      default_subagent_model: 'gpt-5.6-luna',
      default_subagent_reasoning_effort: 'max',
    },
  });
});
