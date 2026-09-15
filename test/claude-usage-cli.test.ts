import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { allCatalogs, LOCALES } from '../src/i18n/index.ts';
import { baton, tmpProject } from './helpers.ts';

const secret = 'synthetic-private-prompt';
function seed(cwd: string, model = 'claude-sonnet-4-20250514'): string {
  const directory = path.join(cwd, 'selected');
  mkdirSync(directory);
  writeFileSync(path.join(directory, 'observations.jsonl'), JSON.stringify({
    type: 'assistant', sessionId: 'synthetic-session-id', requestId: 'synthetic-request-id',
    cwd: realpathSync(cwd), isSidechain: false,
    message: { id: 'synthetic-message-id', type: 'message', role: 'assistant', model,
      content: [{ type: 'text', text: secret }],
      usage: { input_tokens: 12, output_tokens: 4, cache_creation_input_tokens: 3, cache_read_input_tokens: 2 } },
  }) + '\n');
  return directory;
}

test('Claude JSON is identical in all eight locales and never writes snapshots or reads settings', async () => {
  const cwd = tmpProject();
  try {
    const sessionsDir = seed(cwd);
    mkdirSync(path.join(cwd, '.baton/usage'), { recursive: true });
    const snapshot = path.join(cwd, '.baton/usage/synthetic.json');
    writeFileSync(snapshot, 'existing Codex snapshot');
    const snapshotFiles = readdirSync(path.dirname(snapshot)).sort();
    writeFileSync(path.join(cwd, '.baton/baton.yaml'), 'invalid: [');
    writeFileSync(path.join(cwd, '.baton/prices.json'), 'invalid JSON');
    let baseline = '';
    for (const locale of LOCALES) {
      const result = baton(cwd, ['usage', '--platform', 'claude', '--sessions-dir', sessionsDir, '--json', '--lang', locale], { CLAUDE_CONFIG_DIR: '' });
      assert.equal(result.code, 0, result.err);
      if (baseline) assert.equal(result.out, baseline); else baseline = result.out;
      const report = JSON.parse(result.out);
      assert.deepEqual(Object.keys(report).sort(), ['platform', 'schemaVersion', 'scope', 'coverage', 'integrity', 'counters', 'byModel', 'warnings'].sort());
      assert.equal(report.scope, 'selected_transcript_observations');
      assert.equal(report.coverage, 'partial');
      assert.deepEqual(report.counters, { input_tokens: 12, output_tokens: 4, cache_creation_input_tokens: 3, cache_read_input_tokens: 2 });
      for (const privateValue of [cwd, sessionsDir, secret, 'synthetic-session-id', 'synthetic-request-id', 'synthetic-message-id']) assert.ok(!result.out.includes(privateValue));
    }
    assert.equal(readFileSync(snapshot, 'utf8'), 'existing Codex snapshot');
    assert.deepEqual(readdirSync(path.dirname(snapshot)).sort(), snapshotFiles);
    assert.equal(readFileSync(path.join(cwd, '.baton/prices.json'), 'utf8'), 'invalid JSON');
  } finally { rmSync(cwd, { recursive: true, force: true }); }
});

test('Claude preflight rejects missing directory, since and config override before reading invalid paths', () => {
  const cwd = tmpProject();
  try {
    const missing = path.join(cwd, 'private-nonexistent');
    const cases = [
      { args: [], env: { CLAUDE_CONFIG_DIR: '' }, reason: /explicit --sessions-dir/ },
      { args: ['--sessions-dir', missing, '--since', 'private-invalid-date'], env: { CLAUDE_CONFIG_DIR: '' }, reason: /--since/ },
      { args: ['--sessions-dir', missing], env: { CLAUDE_CONFIG_DIR: 'private-config-value' }, reason: /CLAUDE_CONFIG_DIR/ },
    ];
    for (const item of cases) {
      const result = baton(cwd, ['usage', '--platform', 'claude', ...item.args], item.env);
      assert.equal(result.code, 2, result.err);
      assert.match(result.err, item.reason);
      assert.equal(result.out, '');
      assert.ok(!result.err.includes(cwd));
      assert.ok(!result.err.includes('private-config-value'));
      assert.ok(!result.err.includes('private-invalid-date'));
      assert.equal(existsSync(path.join(cwd, '.baton')), false);
    }
    const invalid = baton(cwd, ['usage', '--platform', 'claude', '--sessions-dir', missing], { CLAUDE_CONFIG_DIR: '' });
    assert.equal(invalid.code, 1);
    assert.ok(!invalid.err.includes(cwd));
    assert.ok(!invalid.err.includes('ENOENT'));
    for (const flags of [['--fixed'], ['--online'], ['--sessions-dir', missing]]) {
      const result = baton(cwd, ['doctor', '--platform', 'claude', ...flags], { CLAUDE_CONFIG_DIR: '' });
      assert.equal(result.code, 2);
    }
  } finally { rmSync(cwd, { recursive: true, force: true }); }
});

test('empty evidence is unknown, not zero, and common human output is localized', async () => {
  const cwd = tmpProject();
  try {
    const sessionsDir = path.join(cwd, 'empty'); mkdirSync(sessionsDir);
    for (const locale of LOCALES) {
      const result = baton(cwd, ['usage', '--platform', 'claude', '--sessions-dir', sessionsDir, '--json', '--lang', locale], { CLAUDE_CONFIG_DIR: '' });
      assert.equal(result.code, 0, result.err);
      const report = JSON.parse(result.out);
      assert.equal(report.integrity, 'incomplete');
      assert.deepEqual(Object.values(report.counters), [null, null, null, null]);
      assert.ok(report.warnings.length > 0);
      const human = baton(cwd, ['usage', '--platform', 'claude', '--sessions-dir', sessionsDir, '--lang', locale], { CLAUDE_CONFIG_DIR: '' });
      assert.equal(human.code, 0, human.err);
      for (const key of ['claudeUsageTitle', 'claudeUsageScope', 'claudeUsageInput', 'claudeUsageOutput', 'claudeUsageCacheCreation', 'claudeUsageCacheRead', 'claudeUsageUnverified'] as const) assert.ok(human.out.includes(allCatalogs[locale][key]), locale + '.' + key);
    }
  } finally { rmSync(cwd, { recursive: true, force: true }); }
});

test('custom model labels are redacted in JSON and human output', () => {
  const cwd = tmpProject();
  try {
    const model = 'claude-private-arbitrary-secret';
    const sessionsDir = seed(cwd, model);
    for (const flags of [[], ['--json']]) {
      const result = baton(cwd, ['usage', '--platform', 'claude', '--sessions-dir', sessionsDir, ...flags], { CLAUDE_CONFIG_DIR: '' });
      assert.equal(result.code, 0, result.err);
      for (const privateValue of [model, secret, cwd, 'synthetic-message-id']) assert.ok(!(result.out + result.err).includes(privateValue));
      if (flags.length) {
        const report = JSON.parse(result.out);
        assert.equal(report.byModel[0].model, null);
        assert.equal(report.counters.input_tokens, 12);
      }
    }
  } finally { rmSync(cwd, { recursive: true, force: true }); }
});
