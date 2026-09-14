import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { analyzeThread, collectSessions, readMeta } from '../src/usage/rollout.ts';
import { createUsageReport } from '../src/usage/report.ts';
import { runUsage } from '../src/cli/usage.ts';
import { seedSessions, tmpProject } from './helpers.ts';

function rollout(project: string, events: unknown[]): string {
  const sessions = path.join(project, 'sessions'); mkdirSync(sessions, { recursive: true });
  const file = path.join(sessions, 'rollout-test.jsonl');
  const meta = { timestamp: '2026-01-02T00:00:00Z', type: 'session_meta', payload: { id: 'root', session_id: 'root', cwd: project, timestamp: '2026-01-02T00:00:00Z' } };
  writeFileSync(file, [meta, ...events].map(row => typeof row === 'string' ? row : JSON.stringify(row)).join('\n') + '\n');
  return file;
}
const tokens = { input_tokens: 10, cached_input_tokens: 4, output_tokens: 2, reasoning_output_tokens: 1, total_tokens: 12 };
const context = (turn: string, model: string) => ({ type: 'turn_context', payload: { turn_id: turn, model, effort: 'low' } });
const usage = (turn: string, response: string, thread = 'root') => ({ type: 'token_usage_record', payload: { thread_id: thread, turn_id: turn, response_id: response, usage: tokens } });

test('usage attributes response records per turn and deduplicates responses and rollouts', async () => {
  const project = tmpProject();
  const file = rollout(project, [context('a', 'first'), usage('a', 'one'), usage('a', 'one'), usage('a', 'foreign', 'parent'), context('b', 'second'), usage('b', 'two'), context('c', 'first'), usage('c', 'three')]);
  copyFileSync(file, path.join(project, 'sessions', 'rollout-z-copy.jsonl'));
  const groups = collectSessions(path.join(project, 'sessions'));
  assert.equal(groups.get('root')!.length, 1);
  const thread = await analyzeThread(readMeta(file)!);
  assert.equal(thread.model, 'first');
  assert.equal(thread.perModel.first!.total_tokens, 24);
  assert.equal(thread.perModel.second!.total_tokens, 12);
  assert.deepEqual(thread.responses, { first: 2, second: 1 });
  assert.equal(thread.contexts.length, 3);
});

test('missing usage and partial counters remain unverified, not zero', async () => {
  const project = tmpProject();
  rollout(project, [context('a', 'first'), 'malformed']);
  const report = await createUsageReport({ cwd: project, sessionsDir: path.join(project, 'sessions') });
  assert.equal(report.total.total_tokens, null);
  assert.equal(report.sessions[0]!.threads[0]!.evidenceComplete, false);
  assert.match(report.warnings.join(' '), /Malformed/);
  const file = rollout(project, [context('a', 'first'), { type: 'event_msg', payload: { type: 'token_count', info: { total_token_usage: { input_tokens: 12 } } } }]);
  const thread = await analyzeThread(readMeta(file)!);
  assert.equal(thread.perModel.first!.input_tokens, 12);
  assert.equal(thread.perModel.first!.total_tokens, null);
});

test('since rejects invalid dates and uses UTC metadata rather than filename dates', () => {
  const project = tmpProject(); rollout(project, []);
  assert.throws(() => collectSessions(path.join(project, 'sessions'), { since: '2026-02-30' }), /valid UTC date/);
  assert.throws(() => collectSessions(path.join(project, 'sessions'), { since: '2026-1-2' }), /valid UTC date/);
  assert.equal(collectSessions(path.join(project, 'sessions'), { since: '2026-01-02' }).size, 1);
  assert.equal(collectSessions(path.join(project, 'sessions'), { since: '2026-01-03' }).size, 0);
});

test('snapshot and prices do not follow .baton directory symlinks', async () => {
  const project = tmpProject(); const outside = tmpProject(); const sessions = seedSessions(project);
  symlinkSync(outside, path.join(project, '.baton'));
  writeFileSync(path.join(outside, 'prices.json'), JSON.stringify({ 'gpt-6-astra': { input: 0, cached_input: 0, output: 0 } }));
  let output = '';
  await runUsage({ cwd: project, sessionsDir: sessions, json: true, out: line => { output += line; } });
  const report = JSON.parse(output);
  assert.equal(report.sessions[0].byModel['gpt-6-astra'].costUsd, null);
  assert.match(report.warnings.join(' '), /Snapshot skipped/);
  assert.equal(readFileSync(path.join(outside, 'prices.json'), 'utf8').includes('gpt-6-astra'), true);
});

test('child contexts expose only turns proven to belong to that child', async () => {
  const project = tmpProject(); const sessions = collectSessions(seedSessions(project));
  const child = [...sessions.values()][0]!.find(meta => meta.role === 'worker')!;
  const thread = await analyzeThread(child);
  assert.equal(thread.contexts.length, 1);
  assert.equal(thread.contexts[0]!.model, 'gpt-5.6-luna');
  assert.equal(thread.evidenceComplete, true);
});


test('prototype-like model IDs remain data and invalid prices remain unpriced', async () => {
  const project = tmpProject();
  const file = rollout(project, [context('a', '__proto__'), usage('a', 'one'), context('b', 'constructor'), usage('b', 'two')]);
  const thread = await analyzeThread(readMeta(file)!);
  assert.equal(thread.perModel['__proto__']!.total_tokens, 12);
  assert.equal(thread.responses.constructor, 1);
  mkdirSync(path.join(project, '.baton'));
  writeFileSync(path.join(project, '.baton', 'prices.json'), '{"__proto__":{"input":-1,"cached_input":0,"output":0}}');
  const report = await createUsageReport({ cwd: project, sessionsDir: path.join(project, 'sessions') });
  assert.equal(report.sessions[0]!.byModel['__proto__']!.costUsd, null);
  assert.equal(report.total.costUsd, null);
});

test('linked snapshot directories and targets do not overwrite outside content', async () => {
  for (const target of ['directory', 'file']) {
    const project = tmpProject(); const outside = tmpProject(); const sessions = seedSessions(project);
    mkdirSync(path.join(project, '.baton'));
    const destination = path.join(outside, `${new Date().toISOString().slice(0, 10)}.json`);
    writeFileSync(destination, 'preserve');
    if (target === 'directory') symlinkSync(outside, path.join(project, '.baton', 'usage'));
    else {
      mkdirSync(path.join(project, '.baton', 'usage'));
      symlinkSync(destination, path.join(project, '.baton', 'usage', path.basename(destination)));
    }
    let output = '';
    await runUsage({ cwd: project, sessionsDir: sessions, json: true, out: line => { output += line; } });
    assert.equal(readFileSync(destination, 'utf8'), 'preserve');
    assert.match(JSON.parse(output).warnings.join(' '), /Snapshot skipped/);
  }
});


test('metadata must be the first line and cannot adopt a copied parent header', () => {
  const project = tmpProject(); const file = rollout(project, []);
  const header = readFileSync(file, 'utf8');
  writeFileSync(file, `broken header\n${header}`);
  assert.equal(readMeta(file), null);
  writeFileSync(file, `${JSON.stringify({ type: 'turn_context' })}\n${header}`);
  assert.equal(readMeta(file), null);
});

test('nested response records follow the active model even within the same turn', async () => {
  const project = tmpProject();
  const nested = { type: 'event_msg', payload: { type: 'token_usage_record', ...usage('a', 'two').payload } };
  const file = rollout(project, [context('a', 'first'), usage('a', 'one'), context('a', 'second'), nested]);
  const thread = await analyzeThread(readMeta(file)!);
  assert.equal(thread.perModel.first!.total_tokens, 12);
  assert.equal(thread.perModel.second!.total_tokens, 12);
});

test('guardian string and other sources are listed but excluded from totals', async () => {
  const project = tmpProject(); const file = rollout(project, [context('a', 'first'), usage('a', 'one')]);
  const header = JSON.parse(readFileSync(file, 'utf8').split('\n')[0]!);
  for (const [id, subagent] of [['guardian', 'guardian'], ['review', { other: 'guardian_review' }]] as const) {
    const child = { ...header, payload: { ...header.payload, id, source: { subagent } } };
    writeFileSync(path.join(project, 'sessions', `rollout-${id}.jsonl`), [child, context('b', 'second'), usage('b', id, id)].map(row => JSON.stringify(row)).join('\n'));
  }
  const report = await createUsageReport({ cwd: project, sessionsDir: path.join(project, 'sessions') });
  assert.equal(report.sessions[0]!.threads.length, 3);
  assert.equal(report.sessions[0]!.threads.filter(thread => !thread.counted).length, 2);
  assert.equal(report.total.total_tokens, 12);
  assert.equal(report.sessions[0]!.byModel.second, undefined);
});

test('invalid cache counts do not report negative input or a cache rate over 100 percent', async () => {
  const project = tmpProject();
  rollout(project, [context('a', 'first'), { ...usage('a', 'one'), payload: { ...usage('a', 'one').payload, usage: { ...tokens, cached_input_tokens: 1000 } } }]);
  let output = '';
  await runUsage({ cwd: project, sessionsDir: path.join(project, 'sessions'), json: false, out: line => { output += line + '\n'; } });
  assert.match(output, /Cache hit rate on input: unverified/);
  assert.match(output, /Cached input exceeds/);
  assert.doesNotMatch(output, /-990/);
});


test('UTC date filtering normalizes timezone offsets', () => {
  const project = tmpProject(); const file = rollout(project, []);
  writeFileSync(file, readFileSync(file, 'utf8').replaceAll('2026-01-02T00:00:00Z', '2026-01-02T01:00:00+02:00'));
  assert.equal(collectSessions(path.join(project, 'sessions'), { since: '2026-01-02' }).size, 0);
});

test('partial response histories and impossible reasoning counts warn', async () => {
  const project = tmpProject();
  const file = rollout(project, [context('a', 'first'), usage('a', 'one'), { type: 'event_msg', payload: { type: 'token_count', info: { total_token_usage: { ...tokens, input_tokens: 20, total_tokens: 22 } } } }]);
  const thread = await analyzeThread(readMeta(file)!);
  assert.match(thread.warnings.join(' '), /differ from cumulative/);
  rollout(project, [context('a', 'first'), { ...usage('a', 'one'), payload: { ...usage('a', 'one').payload, usage: { ...tokens, reasoning_output_tokens: 100 } } }]);
  const invalid = await analyzeThread(readMeta(file)!);
  assert.equal(invalid.perModel.first!.reasoning_output_tokens, null);
  assert.match(invalid.warnings.join(' '), /Reasoning output exceeds/);
});


test('fractional and unsafe integer token counters remain unknown', async () => {
  const project = tmpProject();
  const file = rollout(project, [context('a', 'first'), { ...usage('a', 'one'), payload: { ...usage('a', 'one').payload, usage: { ...tokens, input_tokens: 1.5, total_tokens: Number.MAX_SAFE_INTEGER + 1 } } }]);
  const thread = await analyzeThread(readMeta(file)!);
  assert.equal(thread.perModel.first!.input_tokens, null);
  assert.equal(thread.perModel.first!.total_tokens, null);
  assert.match(thread.warnings.join(' '), /missing or invalid/);
});
