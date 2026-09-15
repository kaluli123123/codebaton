import { constants, closeSync, fstatSync, openSync, opendirSync, readSync, realpathSync } from 'node:fs';
import { isUtf8 } from 'node:buffer';
import path from 'node:path';
import { inspectPath } from '../generate/safety.ts';

export interface ClaudeCounters {
  input_tokens: number | null;
  output_tokens: number | null;
  cache_creation_input_tokens: number | null;
  cache_read_input_tokens: number | null;
}
export interface ClaudeTranscriptReport {
  platform: 'claude'; schemaVersion: 1;
  scope: 'selected_transcript_observations'; coverage: 'partial';
  integrity: 'ok' | 'incomplete'; counters: ClaudeCounters;
  byModel: Array<{ model: string | null; counters: ClaudeCounters }>;
  warnings: Array<{ code: string; count: number }>;
}
export interface ClaudeTranscriptLimits {
  entries: number; files: number; bytes: number; lineBytes: number;
  identities: number; models: number;
}
const DEFAULT_LIMITS: ClaudeTranscriptLimits = {
  entries: 4096, files: 256, bytes: 32 * 1024 * 1024, lineBytes: 1024 * 1024,
  identities: 100000, models: 64,
};
const KEYS = ['input_tokens', 'output_tokens', 'cache_creation_input_tokens', 'cache_read_input_tokens'] as const;
function empty(): ClaudeCounters { return { input_tokens: null, output_tokens: null, cache_creation_input_tokens: null, cache_read_input_tokens: null }; }
function object(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
function identity(value: unknown): value is string { return typeof value === 'string' && value.length > 0 && value.length <= 256; }
function safeModel(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 80 || /[^a-z0-9-]/.test(value)) return null;
  return /^(?:sonnet|opus|haiku|claude-(?:(?:sonnet|opus|haiku)-[1-9][0-9]?(?:-[0-9]{1,2})?|[1-9][0-9]?(?:-[0-9]{1,2})?-(?:sonnet|opus|haiku))(?:-[0-9]{8})?)$/.test(value) ? value : null;
}
function sum(a: ClaudeCounters, b: ClaudeCounters): ClaudeCounters {
  return Object.fromEntries(KEYS.map(key => [key, a[key] === null || b[key] === null || !Number.isSafeInteger(a[key]! + b[key]!) ? null : a[key]! + b[key]!])) as unknown as ClaudeCounters;
}
interface Observation {
  signature: string; eligible: boolean; conflict: boolean;
  counters: ClaudeCounters; models: Set<string | null>;
}

/** Read bounded, selected transcript metadata. This never proves complete session usage. */
export async function inspectClaudeTranscripts(options: {
  cwd: string; sessionsDir: string; limits?: Partial<ClaudeTranscriptLimits>;
}): Promise<ClaudeTranscriptReport> {
  const limits = { ...DEFAULT_LIMITS, ...options.limits };
  for (const key of Object.keys(limits) as Array<keyof ClaudeTranscriptLimits>) {
    if (!Number.isSafeInteger(limits[key]) || limits[key] <= 0 || limits[key] > DEFAULT_LIMITS[key]) throw new Error('Invalid transcript limits');
  }
  let project: string;
  try {
    if (typeof options.sessionsDir !== 'string' || !options.sessionsDir || inspectPath(options.sessionsDir).kind !== 'directory') throw new Error();
    project = realpathSync(options.cwd);
  } catch { throw new Error('Cannot inspect selected transcript directory'); }
  const warnings = new Map<string, number>();
  const warn = (code: string): void => { warnings.set(code, Math.min(Number.MAX_SAFE_INTEGER, (warnings.get(code) ?? 0) + 1)); };
  const observations = new Map<string, Observation>();
  const models = new Set<string>();
  let identityLimit = false;
  const parseLine = (bytes: Buffer): void => {
    if (!isUtf8(bytes)) { warn('invalid_utf8'); return; }
    const line = bytes.toString('utf8');
    if (!line.trim()) return;
    let value: unknown;
    try { value = JSON.parse(line); } catch { warn('malformed_json'); return; }
    if (value === null || typeof value !== 'object' || Array.isArray(value)) { warn('invalid_record'); return; }
    const row = object(value);
    if (row.type !== 'assistant') return;
    const message = object(row.message);
    const messageContradiction = (Object.hasOwn(message, 'role') && message.role !== 'assistant') ||
      (Object.hasOwn(message, 'type') && message.type !== 'message');
    if (messageContradiction) warn('message_type_mismatch');
    const eligible = !messageContradiction && row.isSidechain === false && typeof row.cwd === 'string' && path.isAbsolute(row.cwd) && path.normalize(row.cwd) === project;
    if (row.isSidechain !== false) warn(row.isSidechain === true ? 'sidechain_excluded' : 'unknown_sidechain');
    if (typeof row.cwd !== 'string' || !path.isAbsolute(row.cwd) || path.normalize(row.cwd) !== project) warn('project_mismatch');
    if (!identity(row.sessionId) || !identity(message.id) || !identity(row.requestId)) { warn('missing_identity'); return; }
    // A changed request ID for one session/message is ambiguous, not a new charge.
    const key = JSON.stringify([row.sessionId, message.id]);
    const previous = observations.get(key);
    if (!previous && observations.size >= limits.identities) {
      if (!identityLimit) warn('identity_limit');
      identityLimit = true; return;
    }
    const usage = object(message.usage);
    const counters = Object.fromEntries(KEYS.map(key => {
      const n = usage[key];
      return [key, typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 ? n : null];
    })) as unknown as ClaudeCounters;
    if (eligible && KEYS.some(key => counters[key] === null)) warn('invalid_counters');
    let model = safeModel(message.model);
    if (eligible && model === null) warn('model_redacted');
    if (model !== null && !models.has(model)) {
      if (models.size >= limits.models) { model = null; warn('model_limit'); }
      else models.add(model);
    }
    const signature = JSON.stringify([row.requestId, row.cwd, row.isSidechain,
      Object.hasOwn(message, 'role') ? [true, message.role] : [false],
      Object.hasOwn(message, 'type') ? [true, message.type] : [false],
      message.model, ...KEYS.map(key => usage[key])]);
    if (previous) {
      if (previous.signature !== signature) {
        if (!previous.conflict) warn('identity_conflict');
        previous.conflict = true;
      }
      previous.eligible ||= eligible;
      if (eligible) previous.models.add(model);
    } else observations.set(key, { signature, eligible, conflict: false, counters, models: new Set(eligible ? [model] : []) });
  };
  const files: string[] = [];
  let directory;
  try {
    directory = opendirSync(options.sessionsDir);
    let count = 0;
    for (;;) {
      const entry = directory.readSync();
      if (!entry) break;
      if (++count > limits.entries) { warn('entry_limit'); files.length = 0; break; }
      if (entry.isDirectory()) { warn('child_directory_excluded'); continue; }
      if (!entry.name.endsWith('.jsonl')) continue;
      if (!entry.isFile()) { warn('unsafe_file_excluded'); continue; }
      files.push(entry.name);
    }
  } catch { throw new Error('Cannot inspect selected transcript directory'); }
  finally { if (directory) { try { directory.closeSync(); } catch { throw new Error('Cannot inspect selected transcript directory'); } } }
  files.sort();
  if (files.length > limits.files) { warn('file_limit'); files.length = limits.files; }
  let consumed = 0;
  for (const name of files) {
    if (consumed >= limits.bytes) { warn('byte_limit'); break; }
    const file = path.join(options.sessionsDir, name);
    let fd: number | undefined;
    try {
      if (inspectPath(file).kind !== 'file') { warn('unsafe_file_excluded'); continue; }
      fd = openSync(file, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
      const stat = fstatSync(fd);
      if (!stat.isFile()) { warn('unsafe_file_excluded'); continue; }
      let remaining = stat.size;
      let pending = Buffer.alloc(0);
      let skipping = false;
      const buffer = Buffer.alloc(Math.min(64 * 1024, limits.bytes));
      while (remaining > 0) {
        const allowance = Math.min(buffer.length, remaining, limits.bytes - consumed);
        if (allowance <= 0) { warn('byte_limit'); break; }
        const count = readSync(fd, buffer, 0, allowance, null);
        if (!count) { warn('file_changed'); break; }
        remaining -= count; consumed += count;
        let start = 0;
        for (let i = 0; i <= count; i++) {
          if (i !== count && buffer[i] !== 10) continue;
          const part = buffer.subarray(start, i);
          if (!skipping) {
            if (pending.length + part.length > limits.lineBytes) { pending = Buffer.alloc(0); skipping = true; warn('line_limit'); }
            else pending = Buffer.concat([pending, part]);
          }
          if (i < count) {
            if (!skipping) parseLine(pending);
            pending = Buffer.alloc(0); skipping = false;
          }
          start = i + 1;
        }
      }
      if (remaining === 0 && pending.length && !skipping) parseLine(pending);
      const after = fstatSync(fd);
      if (after.size !== stat.size || after.mtimeMs !== stat.mtimeMs || after.ctimeMs !== stat.ctimeMs) warn('file_changed');
    } catch { warn('file_read_failed'); }
    finally { if (fd !== undefined) { try { closeSync(fd); } catch { warn('file_read_failed'); } } }
  }
  const byModel = new Map<string | null, ClaudeCounters>();
  let total: ClaudeCounters | undefined;
  for (const observation of observations.values()) {
    if (!observation.eligible) continue;
    const counters = observation.conflict ? empty() : observation.counters;
    for (const model of observation.models) {
      const previous = byModel.get(model);
      const next = previous ? sum(previous, counters) : { ...counters };
      if (previous && KEYS.some(key => previous[key] !== null && counters[key] !== null && next[key] === null)) warn('counter_overflow');
      byModel.set(model, next);
    }
    const next = total ? sum(total, counters) : { ...counters };
    if (total && KEYS.some(key => total![key] !== null && counters[key] !== null && next[key] === null)) warn('counter_overflow');
    total = next;
  }
  if (!total) warn('no_eligible_evidence');
  return {
    platform: 'claude', schemaVersion: 1, scope: 'selected_transcript_observations', coverage: 'partial',
    integrity: warnings.size ? 'incomplete' : 'ok', counters: total ?? empty(),
    byModel: [...byModel].sort(([a], [b]) => (a ?? '').localeCompare(b ?? '')).map(([model, counters]) => ({ model, counters })),
    warnings: [...warnings].sort(([a], [b]) => a.localeCompare(b)).map(([code, count]) => ({ code, count })),
  };
}
