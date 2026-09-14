import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { analyzeThread, collectSessions, readMeta } from '../src/usage/rollout.ts';
import { baton, FIXTURE_ROOT, FIXTURE_WORKER, seedSessions, tmpProject } from './helpers.ts';

// Expected numbers below come from running the reference script
// (codex-astra-luna-orchestrator scripts/token_usage.py --format json) on the same rollouts.

test('rollouts are grouped by session and summed per model like the reference script', async () => {
  const project = tmpProject();
  const sessions = collectSessions(seedSessions(project), { since: '2026-09-14' });
  assert.deepEqual([...sessions.keys()], [FIXTURE_ROOT]);
  const metas = sessions.get(FIXTURE_ROOT)!;
  assert.equal(metas.length, 2);

  const root = await analyzeThread(metas.find((m) => m.id === FIXTURE_ROOT)!);
  assert.equal(root.role, 'root');
  assert.equal(root.model, 'gpt-6-astra');
  assert.equal(root.effort, 'medium');
  assert.equal(root.cliVersion, '0.153.4');
  assert.deepEqual(root.responses, { 'gpt-6-astra': 3 });
  assert.deepEqual(root.perModel, {
    'gpt-6-astra': { input_tokens: 88448, cached_input_tokens: 58496, output_tokens: 185, reasoning_output_tokens: 14, total_tokens: 88633 },
  });
  assert.equal(root.started, '2026-09-14T13:01:23.485Z');
  assert.equal(root.ended, '2026-09-14T13:02:06.051Z');
  assert.equal(root.rateLast?.plan_type, 'pro');
  assert.equal((root.rateLast?.primary as { window_minutes: number }).window_minutes, 10080);

  const worker = await analyzeThread(metas.find((m) => m.id === FIXTURE_WORKER)!);
  assert.equal(worker.role, 'worker');
  assert.equal(worker.nickname, 'Worker');
  assert.equal(worker.parentThreadId, FIXTURE_ROOT);
  // The child file starts with a copy of the parent's turn_context; the last one wins.
  assert.equal(worker.model, 'gpt-5.6-luna');
  assert.equal(worker.effort, 'max');
  assert.deepEqual(worker.responses, { 'gpt-5.6-luna': 2 });
  assert.deepEqual(worker.perModel, {
    'gpt-5.6-luna': { input_tokens: 73227, cached_input_tokens: 35584, output_tokens: 367, reasoning_output_tokens: 257, total_tokens: 73594 },
  });

  assert.equal(collectSessions(path.join(project, 'sessions'), { since: '2026-09-15' }).size, 0);
});

test('a rollout without token_usage_record falls back to the last cumulative token_count', async () => {
  const project = tmpProject();
  const day = path.join(project, 'sessions', '2026', '01', '02');
  mkdirSync(day, { recursive: true });
  const file = path.join(day, 'rollout-2026-01-02T10-00-00-aaaaaaaa-0000-0000-0000-000000000000.jsonl');
  writeFileSync(
    file,
    [
      JSON.stringify({ timestamp: '2026-01-02T02:00:00.000Z', type: 'session_meta', payload: { id: 'aaaaaaaa-0000-0000-0000-000000000000', session_id: 'aaaaaaaa-0000-0000-0000-000000000000', timestamp: '2026-01-02T02:00:00.000Z', cwd: project } }),
      'not json',
      JSON.stringify({ timestamp: '2026-01-02T02:00:30.000Z', type: 'event_msg', payload: { type: 'token_count', info: { total_token_usage: { input_tokens: 10, cached_input_tokens: 4, output_tokens: 2, reasoning_output_tokens: 1, total_tokens: 12 } } } }),
      '',
    ].join('\n'),
  );
  const meta = readMeta(file);
  assert.ok(meta);
  const thread = await analyzeThread(meta);
  assert.equal(thread.model, null);
  assert.deepEqual(thread.responses, {});
  assert.deepEqual(thread.perModel, {
    unknown: { input_tokens: 10, cached_input_tokens: 4, output_tokens: 2, reasoning_output_tokens: 1, total_tokens: 12 },
  });
  assert.equal(thread.ended, '2026-01-02T02:00:30.000Z');
});

test('baton usage reports the project sessions, prices nothing it does not know, and writes a snapshot', () => {
  const project = tmpProject();
  const sessions = seedSessions(project);

  const json = baton(project, ['usage', '--since', '2026-09-14', '--sessions-dir', sessions, '--json']);
  assert.equal(json.code, 0, json.err);
  const report = JSON.parse(json.out);
  assert.equal(report.sessions.length, 1);
  const session = report.sessions[0];
  assert.equal(session.root, FIXTURE_ROOT);
  assert.deepEqual(
    session.threads.map((t: { role: string; model: string; effort: string }) => [t.role, t.model, t.effort]),
    [
      ['root', 'gpt-6-astra', 'medium'],
      ['worker', 'gpt-5.6-luna', 'max'],
    ],
  );
  assert.equal(session.byModel['gpt-5.6-luna'].total_tokens, 73594);
  assert.equal(session.byModel['gpt-5.6-luna'].responses, 2);
  assert.equal(session.byModel['gpt-6-astra'].costUsd, null);
  assert.equal(session.total.total_tokens, 162227);
  assert.equal(session.total.responses, 5);
  assert.equal(session.rateLimit.plan, 'pro');
  assert.equal(session.rateLimit.primary.windowMinutes, 10080);
  assert.equal(report.total.total_tokens, 162227);
  assert.equal(existsSync(path.join(project, '.baton')), false, 'no snapshot without a .baton directory');

  mkdirSync(path.join(project, '.baton'));
  const text = baton(project, ['usage', '--since', '2026-09-14', '--sessions-dir', sessions]);
  assert.equal(text.code, 0, text.err);
  assert.match(text.out, /worker \(Worker\)\s+gpt-5\.6-luna \/ max\s+2\s+37,643\s+35,584\s+367\s+257\s+73,594/);
  assert.match(text.out, /gpt-6-astra\s+1\s+3\s+29,952\s+58,496\s+185\s+14\s+88,633\s+unpriced/);
  assert.match(text.out, /Cache hit rate on input: 58\.2%/);
  assert.match(text.out, /rate limit \(pro, 7d window\): 19% -> 19%/);
  const snapshots = path.join(project, '.baton', 'usage');
  assert.ok(existsSync(snapshots));
  const snapshot = JSON.parse(readFileSync(path.join(snapshots, `${report.generatedAt.slice(0, 10)}.json`), 'utf8'));
  assert.equal(snapshot.total.total_tokens, 162227);

  writeFileSync(path.join(project, '.baton', 'prices.json'), JSON.stringify({ 'gpt-6-astra': { input: 2, cached_input: 0.5, output: 10 } }));
  const priced = baton(project, ['usage', '--since', '2026-09-14', '--sessions-dir', sessions, '--json']);
  assert.equal(priced.code, 0, priced.err);
  const byModel = JSON.parse(priced.out).sessions[0].byModel;
  // (88448 - 58496) * 2 + 58496 * 0.5 + 185 * 10 = 91002 per million tokens.
  assert.equal(byModel['gpt-6-astra'].costUsd, 0.091002);
  assert.equal(byModel['gpt-5.6-luna'].costUsd, null);

  const elsewhere = tmpProject();
  const none = baton(elsewhere, ['usage', '--since', '2026-09-14', '--sessions-dir', sessions]);
  assert.equal(none.code, 0, none.err);
  assert.match(none.out, /No sessions/);
});
