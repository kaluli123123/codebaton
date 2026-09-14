import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const root = path.join(import.meta.dirname, '..');

test('public fixtures contain pseudonymous linked identifiers and no conversation bodies', () => {
  const directory = path.join(root, 'test', 'fixtures', 'sessions', '2026', '09', '14');
  const allowed = new Set(['session_meta', 'event_msg', 'turn_context', 'token_usage_record']);
  let records = 0;
  for (const name of readdirSync(directory)) {
    assert.match(name, /00000000-0000-4000-8000-\d{12}\.jsonl$/);
    const text = readFileSync(path.join(directory, name), 'utf8');
    assert.doesNotMatch(text, /\/Users\/|\/home\/|resets_at|reset_after_seconds/);
    for (const identifier of text.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g) ?? []) {
      assert.match(identifier, /^00000000-0000-4000-8000-\d{12}$/);
    }
    for (const line of text.trim().split('\n')) {
      const record = JSON.parse(line);
      assert.ok(allowed.has(record.type));
      assert.ok(!['user_message', 'agent_message'].includes(record.payload?.type));
      records++;
    }
  }
  assert.ok(records > 0);
});

test('release metadata builds before packing and restricts package content', () => {
  const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
  assert.equal(pkg.license, 'Apache-2.0');
  assert.equal(pkg.scripts.prepack, 'npm run build');
  assert.equal(pkg.repository.url, 'git+https://github.com/kaluli123123/codebaton.git');
  assert.ok(pkg.files.includes('LICENSE'));
  assert.ok(pkg.files.includes('THIRD_PARTY_NOTICES.md'));
  assert.ok(!pkg.files.includes('docs'));
  assert.ok(!pkg.files.includes('test'));
  assert.match(readFileSync(path.join(root, 'LICENSE'), 'utf8'), /Apache License/);
});

test('runtime dependency license notices match the lockfile', () => {
  const lock = JSON.parse(readFileSync(path.join(root, 'package-lock.json'), 'utf8'));
  const notices = readFileSync(path.join(root, 'THIRD_PARTY_NOTICES.md'), 'utf8');
  for (const name of ['smol-toml', 'yaml']) {
    const license = lock.packages[`node_modules/${name}`].license;
    assert.equal(typeof license, 'string');
    assert.ok(notices.includes(`\`${name}\` under the ${license} license`), `Incorrect license notice for ${name}`);
  }
});
