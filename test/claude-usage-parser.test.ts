import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { tmpProject } from './helpers.ts';
import { inspectClaudeTranscripts, type ClaudeTranscriptLimits } from '../src/usage/claude.ts';

const counters = { input_tokens: 3, output_tokens: 7, cache_creation_input_tokens: 11, cache_read_input_tokens: 13 };
function fixture() {
  const cwd = realpathSync(tmpProject()); const sessionsDir = path.join(cwd, 'logs'); mkdirSync(sessionsDir);
  const row = (extra: Record<string, unknown> = {}, message: Record<string, unknown> = {}) => ({
    type: 'assistant', sessionId: 'session-one', requestId: 'request-one', uuid: 'row-one',
    isSidechain: false, cwd, message: { id: 'message-one', model: 'claude-sonnet-4-5-20250929', usage: counters, ...message }, ...extra,
  });
  const write = (rows: unknown[], name = 'a.jsonl') => writeFileSync(path.join(sessionsDir, name), rows.map(row => JSON.stringify(row)).join('\n') + '\n');
  const read = (limits?: Partial<ClaudeTranscriptLimits>) => inspectClaudeTranscripts({ cwd, sessionsDir, limits });
  return { cwd, sessionsDir, row, write, read };
}
const has = (report: Awaited<ReturnType<typeof inspectClaudeTranscripts>>, code: string) => report.warnings.some(warning => warning.code === code);
const allNull = (value: object) => assert.ok(Object.values(value).every(item => item === null));

test('Claude observed native counters deduplicate repeated pairs across UUIDs and files', async () => {
  const f = fixture(); f.write([f.row(), f.row({ uuid: 'row-two' })]); f.write([f.row()], 'b.jsonl');
  const r = await f.read(); assert.deepEqual(r.counters, counters); assert.equal(r.integrity, 'ok');
  assert.equal(r.coverage, 'partial'); assert.equal(r.byModel.length, 1);
  assert.deepEqual(Object.keys(r).sort(), ['platform', 'schemaVersion', 'scope', 'coverage', 'integrity', 'counters', 'byModel', 'warnings'].sort());
});
test('Claude distinct messages count separately without Codex cache subtraction', async () => {
  const f = fixture(); f.write([f.row(), f.row({ requestId: 'request-two' }, { id: 'message-two' })]);
  const r = await f.read(); assert.equal(r.counters.input_tokens, 6); assert.equal(r.counters.cache_read_input_tokens, 26);
});
test('Claude identity conflicts poison totals, changed requests and both model buckets', async () => {
  for (const variant of ['request', 'model', 'counter', 'cwd', 'sidechain']) {
    const f = fixture();
    const other = variant === 'request' ? f.row({ requestId: 'request-two' }) : variant === 'model' ? f.row({}, { model: 'opus' }) :
      variant === 'counter' ? f.row({}, { usage: { ...counters, input_tokens: 4 } }) : variant === 'cwd' ? f.row({ cwd: '/unrelated' }) : f.row({ isSidechain: true });
    f.write([f.row(), other]); const r = await f.read(); allNull(r.counters); assert.ok(has(r, 'identity_conflict'));
    for (const model of r.byModel) allNull(model.counters);
    if (variant === 'model') assert.equal(r.byModel.length, 2);
  }
});
test('Claude missing identities, unknown ownership and unrelated projects are excluded', async () => {
  for (const extra of [{ sessionId: null }, { requestId: '' }, { isSidechain: undefined }, { isSidechain: 'false' }, { isSidechain: true }, { cwd: 'relative' }, { cwd: '/unrelated' }]) {
    const f = fixture(); f.write([f.row(extra)]); const r = await f.read(); allNull(r.counters); assert.equal(r.integrity, 'incomplete');
  }
  const f = fixture(); f.write([f.row({}, { id: null })]); assert.ok(has(await f.read(), 'missing_identity'));
});
test('Claude invalid or missing counters stay null and safe-integer overflow is explicit', async () => {
  for (const value of [undefined, -1, 1.5, Number.MAX_SAFE_INTEGER + 1, '3']) {
    const f = fixture(); f.write([f.row({}, { usage: { ...counters, input_tokens: value } })]);
    const r = await f.read(); assert.equal(r.counters.input_tokens, null); assert.equal(r.counters.output_tokens, 7); assert.ok(has(r, 'invalid_counters'));
  }
  const f = fixture(); f.write([f.row({}, { usage: { ...counters, input_tokens: Number.MAX_SAFE_INTEGER } }), f.row({ requestId: 'second' }, { id: 'second' })]);
  const r = await f.read(); assert.equal(r.counters.input_tokens, null); assert.ok(has(r, 'counter_overflow'));
});
test('Claude model values and content cannot leak private text, paths or identifiers', async () => {
  for (const model of ['claude-secret-private-text', 'claude-sonnet-4\u001b[2J', 'claude-sonnet-4\n', '__proto__', 'constructor', 'private-secret', null, {}]) {
    const f = fixture(); f.write([f.row({ sessionId: 'private-session', requestId: 'private-request' }, { model, content: [{ text: 'private-secret' }], id: 'private-message' })]);
    const r = await f.read(); assert.equal(r.byModel[0]?.model, null); assert.deepEqual(r.counters, counters);
    const json = JSON.stringify(r); for (const text of ['private', f.cwd, 'constructor', '__proto__', '\\u001b']) assert.ok(!json.includes(text));
  }
});
test('Claude malformed JSON, invalid UTF-8 and truncated records warn without leaking', async () => {
  const f = fixture(); writeFileSync(path.join(f.sessionsDir, 'a.jsonl'), Buffer.concat([Buffer.from('{private\n'), Buffer.from([0xff, 10]), Buffer.from(JSON.stringify(f.row()) + '\n{"secret":')]));
  const r = await f.read(); assert.deepEqual(r.counters, counters); assert.ok(has(r, 'invalid_utf8')); assert.ok(has(r, 'malformed_json')); assert.ok(!JSON.stringify(r).includes('secret'));
});
test('Claude oversized lines are skipped as a whole, not parsed from a trailing fragment', async () => {
  const f = fixture(); const valid = JSON.stringify(f.row());
  writeFileSync(path.join(f.sessionsDir, 'a.jsonl'), 'x'.repeat(70000) + valid + '\n' + valid + '\n');
  const r = await f.read({ lineBytes: 1024 }); assert.deepEqual(r.counters, counters); assert.ok(has(r, 'line_limit'));
});
test('Claude directory and file budgets are bounded and entry overflow fails closed', async () => {
  const f = fixture(); f.write([f.row()]); f.write([f.row({ requestId: 'two' }, { id: 'two' })], 'b.jsonl');
  const entries = await f.read({ entries: 1 }); allNull(entries.counters); assert.ok(has(entries, 'entry_limit'));
  const files = await f.read({ files: 1 }); assert.deepEqual(files.counters, counters); assert.ok(has(files, 'file_limit'));
  const bytes = await f.read({ bytes: 10 }); allNull(bytes.counters); assert.ok(has(bytes, 'byte_limit'));
});
test('Claude cumulative byte, identity and model budgets span files', async () => {
  const f = fixture(); f.write([f.row()]); f.write([f.row({ requestId: 'two' }, { id: 'two', model: 'opus' })], 'b.jsonl');
  const identities = await f.read({ identities: 1 }); assert.deepEqual(identities.counters, counters); assert.ok(has(identities, 'identity_limit'));
  const models = await f.read({ models: 1 }); assert.ok(has(models, 'model_limit')); assert.ok(models.byModel.some(model => model.model === null));
  const bytes = await f.read({ bytes: Buffer.byteLength(JSON.stringify(f.row()) + '\n') }); assert.deepEqual(bytes.counters, counters); assert.ok(has(bytes, 'byte_limit'));
});
test('Claude does not recurse into children or read symlink/FIFO files', async () => {
  const f = fixture(); mkdirSync(path.join(f.sessionsDir, 'children')); f.write([f.row()], 'children/child.jsonl');
  symlinkSync(path.join(f.sessionsDir, 'children/child.jsonl'), path.join(f.sessionsDir, 'linked.jsonl'));
  if (process.platform !== 'win32') assert.equal(spawnSync('mkfifo', [path.join(f.sessionsDir, 'fifo.jsonl')]).status, 0);
  const r = await f.read(); allNull(r.counters); assert.ok(has(r, 'child_directory_excluded')); assert.ok(has(r, 'unsafe_file_excluded'));
});
test('Claude rejects unsafe roots and ancestors with generic errors only', async () => {
  const f = fixture(); const link = path.join(f.cwd, 'linked'); symlinkSync(f.sessionsDir, link);
  for (const sessionsDir of [link, path.join(link, 'nested'), path.join(f.cwd, 'missing')]) {
    await assert.rejects(inspectClaudeTranscripts({ cwd: f.cwd, sessionsDir }), error => error instanceof Error && error.message === 'Cannot inspect selected transcript directory');
  }
});
test('Claude empty input is unknown and invalid caller limits fail safely', async () => {
  const f = fixture(); const r = await f.read(); allNull(r.counters); assert.ok(has(r, 'no_eligible_evidence'));
  await assert.rejects(f.read({ bytes: 0 }), /Invalid transcript limits/);
});

test('Claude contradictory nested message types are excluded and poison matching valid copies', async () => {
  for (const contradiction of [{ role: 'user' }, { type: 'tool_result' }, { role: null }, { type: null }]) {
    const f = fixture();
    f.write([f.row({}, contradiction)]);
    const lone = await f.read(); allNull(lone.counters); assert.equal(lone.byModel.length, 0);
    assert.ok(has(lone, 'message_type_mismatch'));
    for (const reverse of [false, true]) {
      const valid = f.row({}, { role: 'assistant', type: 'message' });
      const invalid = f.row({}, { role: 'assistant', type: 'message', ...contradiction });
      f.write(reverse ? [invalid, valid] : [valid, invalid]);
      const r = await f.read(); allNull(r.counters);
      assert.equal(r.integrity, 'incomplete'); assert.ok(has(r, 'identity_conflict'));
      for (const model of r.byModel) allNull(model.counters);
    }
  }
});
