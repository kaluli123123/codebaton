import assert from 'node:assert/strict';
import { appendFileSync, chmodSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { createUsageReport } from '../src/usage/report.ts';
import { runUsage } from '../src/cli/usage.ts';
import { tmpProject } from './helpers.ts';

function fixture(cwd: string, sessionsDir: string, role = 'root', zero = false): void {
  mkdirSync(sessionsDir, { recursive: true });
  const rows: unknown[] = [{ type: 'session_meta', payload: { id: 'root', cwd, agent_role: role, timestamp: '2026-01-02T00:00:00Z' } }];
  if (zero) rows.push({ type: 'turn_context', payload: { turn_id: 't', model: 'test-model', effort: 'low' } },
    { type: 'token_usage_record', payload: { thread_id: 'root', turn_id: 't', response_id: 'r', usage: { input_tokens: 0, cached_input_tokens: 0, output_tokens: 0, reasoning_output_tokens: 0, total_tokens: 0 } } });
  writeFileSync(path.join(sessionsDir, 'rollout-test.jsonl'), rows.map(row => JSON.stringify(row)).join('\n'));
}
function unknown(total: Awaited<ReturnType<typeof createUsageReport>>['total']): void {
  assert.ok(Object.values(total).every(value => value === null), JSON.stringify(total));
}

for (const kind of ['missing', 'not-directory', 'empty', 'metadata', 'project', 'since'] as const) {
  test(`usage keeps ${kind} discovery distinct and totals unknown`, async () => {
    const cwd = tmpProject(); const sessionsDir = path.join(cwd, 'sessions');
    const expected = {
      missing: /Sessions directory is missing/,
      'not-directory': /Sessions path is not a directory/,
      empty: /No rollout files found/,
      metadata: /No valid session metadata found/,
      project: /No session logs match this project/,
      since: /No session logs match the since filter/,
    }[kind];
    if (kind === 'not-directory') writeFileSync(sessionsDir, 'private-content');
    if (kind === 'empty' || kind === 'metadata') mkdirSync(sessionsDir);
    if (kind === 'metadata') writeFileSync(path.join(sessionsDir, 'rollout-invalid.jsonl'), 'private-malformed-content');
    if (kind === 'project' || kind === 'since') fixture(kind === 'project' ? tmpProject() : cwd, sessionsDir);
    const report = await createUsageReport({ cwd, sessionsDir, ...(kind === 'since' ? { since: '2026-02-01' } : {}) });
    unknown(report.total);
    assert.match(report.warnings.join(' '), expected);
    assert.doesNotMatch(report.warnings.join(' '), /private-content|private-malformed-content/);
  });
}

test('excluded-only sessions have unknown totals while observed zero tokens stay zero', async () => {
  const cwd = tmpProject(); const sessionsDir = path.join(cwd, 'sessions');
  fixture(cwd, sessionsDir, 'guardian', true);
  const excluded = await createUsageReport({ cwd, sessionsDir });
  unknown(excluded.total); unknown(excluded.sessions[0]!.total);
  fixture(cwd, sessionsDir, 'root', true);
  const zero = await createUsageReport({ cwd, sessionsDir });
  assert.equal(zero.total.total_tokens, 0); assert.equal(zero.total.responses, 1);
  assert.equal(zero.total.costUsd, null);
  mkdirSync(path.join(cwd, '.baton'));
  writeFileSync(path.join(cwd, '.baton', 'prices.json'), JSON.stringify({ 'test-model': { input: 1, cached_input: 1, output: 1 } }));
  assert.equal((await createUsageReport({ cwd, sessionsDir })).total.costUsd, 0);
});

test('unreadable discovery is visible, including partial directory failures', async t => {
  const cwd = tmpProject(); const sessionsDir = path.join(cwd, 'sessions');
  fixture(cwd, sessionsDir, 'root', true);
  const blocked = path.join(sessionsDir, 'blocked'); mkdirSync(blocked); chmodSync(blocked, 0);
  try {
    try { readdirSync(blocked); t.skip('Directory permissions are not enforced for this user'); return; } catch { /* Verify the permission fixture. */ }
    const partial = await createUsageReport({ cwd, sessionsDir });
    assert.equal(partial.total.total_tokens, 0);
    assert.match(partial.warnings.join(' '), /Cannot read sessions directory; discovery is incomplete/);
    const unreadable = await createUsageReport({ cwd, sessionsDir: blocked });
    unknown(unreadable.total);
    assert.match(unreadable.warnings.join(' '), /Cannot read sessions directory; discovery is incomplete/);
    assert.doesNotMatch(partial.warnings.join(' '), new RegExp(cwd));
  } finally { chmodSync(blocked, 0o700); }
});

test('CLI usage exposes unknown JSON totals and human discovery warnings', async () => {
  const cwd = tmpProject(); const sessionsDir = path.join(cwd, 'missing');
  const output: string[] = [];
  await runUsage({ cwd, sessionsDir, json: true, out: line => output.push(line) });
  unknown(JSON.parse(output.join('')).total);
  output.length = 0;
  await runUsage({ cwd, sessionsDir, json: false, out: line => output.push(line) });
  assert.match(output.join(' '), /Sessions directory is missing/);
});

test('since diagnostics use this project rather than unrelated surviving sessions', async () => {
  const cwd = tmpProject(); const sessionsDir = path.join(cwd, 'sessions');
  fixture(cwd, sessionsDir);
  const other = path.join(sessionsDir, 'other'); fixture(tmpProject(), other);
  writeFileSync(path.join(other, 'rollout-test.jsonl'), JSON.stringify({ type: 'session_meta', payload: { id: 'other', cwd: tmpProject(), timestamp: '2026-03-01T00:00:00Z' } }));
  const report = await createUsageReport({ cwd, sessionsDir, since: '2026-02-01' });
  unknown(report.total);
  assert.match(report.warnings.join(' '), /No session logs match the since filter/);
  assert.doesNotMatch(report.warnings.join(' '), /No session logs match this project/);
});

test('unreadable rollout metadata reports discovery failure without leaking paths', async t => {
  const cwd = tmpProject(); const sessionsDir = path.join(cwd, 'sessions'); fixture(cwd, sessionsDir);
  const file = path.join(sessionsDir, 'rollout-test.jsonl'); chmodSync(file, 0);
  try {
    const report = await createUsageReport({ cwd, sessionsDir });
    if (report.sessions.length > 0) { t.skip('File permissions are not enforced for this user'); return; }
    unknown(report.total);
    assert.match(report.warnings.join(' '), /Cannot read rollout metadata; discovery is incomplete/);
    assert.doesNotMatch(report.warnings.join(' '), new RegExp(cwd));
  } finally { chmodSync(file, 0o600); }
});

test('cumulative zero usage preserves zero tokens with unknown response count', async () => {
  const cwd = tmpProject(); const sessionsDir = path.join(cwd, 'sessions'); fixture(cwd, sessionsDir);
  const file = path.join(sessionsDir, 'rollout-test.jsonl');
  const rows = [
    { type: 'turn_context', payload: { turn_id: 't', model: 'test-model', effort: 'low' } },
    { type: 'event_msg', payload: { type: 'token_count', info: { total_token_usage: { input_tokens: 0, cached_input_tokens: 0, output_tokens: 0, reasoning_output_tokens: 0, total_tokens: 0 } } } },
  ];
  appendFileSync(file, '\n' + rows.map(row => JSON.stringify(row)).join('\n'));
  const report = await createUsageReport({ cwd, sessionsDir });
  for (const key of ['input_tokens', 'cached_input_tokens', 'output_tokens', 'reasoning_output_tokens', 'total_tokens'] as const) {
    assert.equal(report.total[key], 0);
    assert.equal(report.sessions[0]!.byModel['test-model']![key], 0);
  }
  assert.equal(report.total.responses, null);
  assert.equal(report.sessions[0]!.byModel['test-model']!.responses, null);
  assert.equal(report.total.costUsd, null);
});

test('empty usage JSON and persisted snapshot preserve identical unknown totals and warnings', async () => {
  const cwd = tmpProject(); const sessionsDir = path.join(cwd, 'missing');
  mkdirSync(path.join(cwd, '.baton'));
  const output: string[] = [];
  await runUsage({ cwd, sessionsDir, json: true, out: line => output.push(line) });
  const report = JSON.parse(output.join(''));
  const snapshot = JSON.parse(readFileSync(path.join(cwd, '.baton', 'usage', `${report.generatedAt.slice(0, 10)}.json`), 'utf8'));
  unknown(report.total); unknown(snapshot.total);
  assert.deepEqual(snapshot, report);
  assert.match(snapshot.warnings.join(' '), /Sessions directory is missing/);
});
