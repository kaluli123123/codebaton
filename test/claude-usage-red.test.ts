import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { tmpProject } from './helpers.ts';
import { inspectClaudeTranscripts } from '../src/usage/claude.ts';

const usage = { input_tokens: 10, output_tokens: 5, cache_creation_input_tokens: 20, cache_read_input_tokens: 100 };
function fixture(t: { after: (fn: () => void) => void }) {
  const cwd = realpathSync(tmpProject());
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const sessionsDir = path.join(cwd, 'logs'); mkdirSync(sessionsDir);
  const row = (extra: Record<string, unknown> = {}, message: Record<string, unknown> = {}) => ({
    type: 'assistant', cwd, sessionId: 'session', requestId: 'request', isSidechain: false,
    message: { id: 'message', model: 'sonnet', usage, ...message }, ...extra,
  });
  const write = (rows: unknown[], file = 'a.jsonl') => writeFileSync(path.join(sessionsDir, file), rows.map(r => JSON.stringify(r)).join('\n') + '\n');
  const read = () => inspectClaudeTranscripts({ cwd, sessionsDir });
  return { cwd, sessionsDir, row, write, read };
}
const allNull = (value: object) => assert.ok(Object.values(value).every(v => v === null));

test('red: conflicting foreign copies poison regardless of file order', async t => {
  const f = fixture(t);
  for (const foreign of [{ cwd: '/private-other-project' }, { isSidechain: true }, { isSidechain: 'false' }]) {
    for (const reverse of [false, true]) {
      f.write([f.row(reverse ? foreign : {})], 'a.jsonl');
      f.write([f.row(reverse ? {} : foreign)], 'b.jsonl');
      const r = await f.read(); allNull(r.counters);
      assert.ok(r.warnings.some(w => w.code === 'identity_conflict'));
      for (const model of r.byModel) allNull(model.counters);
    }
  }
});

test('red: partial then complete usage never silently becomes an exact sum', async t => {
  const f = fixture(t);
  for (const reverse of [false, true]) {
    const partial = f.row({}, { usage: { input_tokens: 10 } });
    f.write(reverse ? [f.row(), partial] : [partial, f.row()]);
    const r = await f.read(); allNull(r.counters);
    assert.equal(r.integrity, 'incomplete');
  }
});

test('red: identical message IDs in different sessions stay distinct', async t => {
  const f = fixture(t); f.write([f.row(), f.row({ sessionId: 'other-session' })]);
  const r = await f.read(); assert.equal(r.counters.input_tokens, 20);
  assert.equal(r.counters.cache_read_input_tokens, 200);
});

test('red: counter zero differs from absent and nested cache data is not added', async t => {
  const f = fixture(t);
  f.write([f.row({}, { usage: { ...usage, cache_creation: { ephemeral_5m_input_tokens: 20 }, cache_read_input_tokens: 0 } })]);
  let r = await f.read(); assert.equal(r.counters.cache_creation_input_tokens, 20);
  assert.equal(r.counters.cache_read_input_tokens, 0);
  f.write([f.row({}, { usage: { input_tokens: 10, output_tokens: 5, cache_creation_input_tokens: 20 } })]);
  r = await f.read(); assert.equal(r.counters.cache_read_input_tokens, null);
  assert.equal(r.counters.input_tokens, 10);
});

test('red: traversal IDs cannot become filesystem paths or output metadata', async t => {
  const f = fixture(t);
  f.write([f.row({ sessionId: '../../private-session', requestId: '/private-request' }, { id: '../private-message', content: 'private-secret' })]);
  const r = await f.read(); assert.deepEqual(r.counters, usage);
  assert.ok(!JSON.stringify(r).includes('private'));
  assert.ok(!JSON.stringify(r).includes(f.cwd));
});

test('red: project prefixes and relative paths do not establish project membership', async t => {
  const f = fixture(t);
  for (const cwd of [f.cwd + '-other', '.', f.cwd + '/child', f.cwd + '\u0000']) {
    f.write([f.row({ cwd })]); const r = await f.read(); allNull(r.counters);
    assert.equal(r.byModel.length, 0);
  }
});

test('red: non-Claude records and blank directories are not zero-consumption evidence', async t => {
  const f = fixture(t);
  f.write([{ type: 'session_meta', payload: { cwd: f.cwd, id: 'codex' } }, { type: 'token_usage_record', payload: { usage } }]);
  const r = await f.read(); allNull(r.counters);
  assert.equal(r.coverage, 'partial'); assert.equal(r.integrity, 'incomplete');
});

test('red: identity cap still detects later conflict of an admitted identity', async t => {
  const f = fixture(t);
  f.write([f.row(), f.row({ requestId: 'second' }, { id: 'second' }), f.row({}, { model: 'opus' })]);
  const r = await inspectClaudeTranscripts({ cwd: f.cwd, sessionsDir: f.sessionsDir, limits: { identities: 1 } });
  allNull(r.counters);
  assert.ok(r.warnings.some(w => w.code === 'identity_limit'));
  assert.ok(r.warnings.some(w => w.code === 'identity_conflict'));
});
