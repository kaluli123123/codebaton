import { closeSync, lstatSync, openSync, readSync, readdirSync, realpathSync } from 'node:fs';
import { createReadStream } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { BatonError } from '../profile/types.ts';

export interface ThreadMeta {
  file: string; id: string; sessionId: string | null; parentThreadId: string | null;
  cwd: string | null; role: string | null; nickname: string | null;
  cliVersion: string | null; started: string | null;
}
export interface TokenUsage {
  input_tokens: number | null; cached_input_tokens: number | null;
  output_tokens: number | null; reasoning_output_tokens: number | null; total_tokens: number | null;
}
export const TOKEN_KEYS = ['input_tokens', 'cached_input_tokens', 'output_tokens', 'reasoning_output_tokens', 'total_tokens'] as const;
export interface Context {
  turnId: string | null; model: string | null; effort: string | null; timestamp: string | null;
}
export interface ThreadReport extends ThreadMeta {
  model: string | null; effort: string | null; ended: string | null;
  perModel: Record<string, TokenUsage>; responses: Record<string, number>;
  rateFirst: Record<string, unknown> | null; rateLast: Record<string, unknown> | null;
  rateFirstAt: string | null; rateLastAt: string | null;
  warnings: string[]; contexts: Context[]; evidenceComplete: boolean;
}
type ObjectValue = Record<string, unknown>;
function object(value: unknown): ObjectValue {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as ObjectValue : {};
}
function text(value: unknown): string | null { return typeof value === 'string' && value.length > 0 ? value : null; }
export function canonicalPath(file: string): string { try { return realpathSync(file); } catch { return path.resolve(file); } }
export function defaultSessionsDir(): string { return path.join(process.env.CODEX_HOME || path.join(os.homedir(), '.codex'), 'sessions'); }
export function validateSince(since?: string): void {
  if (since !== undefined && (!/^\d{4}-\d{2}-\d{2}$/.test(since) || !Number.isFinite(Date.parse(since)) || new Date(since).toISOString().slice(0, 10) !== since)) {
    throw new BatonError('--since must be a valid UTC date in YYYY-MM-DD format');
  }
}
function metaFrom(file: string, row: ObjectValue): ThreadMeta | null {
  const payload = object(row.payload);
  const id = text(payload.id);
  if (!id) return null;
  const subagent = object(payload.source).subagent;
  const spawn = object(object(subagent).thread_spawn);
  const parentThreadId = text(spawn.parent_thread_id) ?? text(payload.parent_thread_id);
  const role = text(spawn.agent_role) ?? text(payload.agent_role) ?? text(subagent) ?? text(object(subagent).other) ?? (parentThreadId ? 'subagent' : text(payload.thread_source) === 'subagent' ? 'subagent' : 'root');
  return { file, id, sessionId: text(payload.session_id), parentThreadId, cwd: text(payload.cwd), role,
    nickname: text(spawn.agent_nickname) ?? text(payload.agent_nickname), cliVersion: text(payload.cli_version),
    started: text(payload.timestamp) ?? text(row.timestamp) };
}
/** Reads only a bounded prefix, never an entire rollout. Identity is the first session_meta. */
export function readMeta(file: string, onReadError?: () => void): ThreadMeta | null {
  let fd: number | undefined;
  try {
    if (!lstatSync(file).isFile()) return null;
    fd = openSync(file, 'r');
    const buffer = Buffer.alloc(64 * 1024);
    let pending = '';
    for (let bytes = 0; bytes < 1024 * 1024;) {
      const count = readSync(fd, buffer, 0, buffer.length, null);
      if (count === 0) break;
      bytes += count; pending += buffer.toString('utf8', 0, count);
      let newline: number;
      while ((newline = pending.indexOf('\n')) >= 0) {
        const line = pending.slice(0, newline); pending = pending.slice(newline + 1);
        try { const row = object(JSON.parse(line)); return row.type === 'session_meta' ? metaFrom(file, row) : null; } catch { return null; }
      }
    }
    try { const row = object(JSON.parse(pending)); return row.type === 'session_meta' ? metaFrom(file, row) : null; } catch { /* Missing metadata is not a session. */ }
    return null;
  } catch { onReadError?.(); return null; } finally { if (fd !== undefined) closeSync(fd); }
}
export interface SessionDiscovery {
  groups: Map<string, ThreadMeta[]>;
  beforeSince: Map<string, ThreadMeta[]>;
  warnings: string[];
}
export function collectSessions(dir: string, options: { since?: string } = {}): Map<string, ThreadMeta[]> {
  return discoverSessions(dir, options).groups;
}
export function discoverSessions(dir: string, options: { since?: string } = {}): SessionDiscovery {
  validateSince(options.since);
  const warnings: string[] = [];
  const warn = (message: string): void => { if (!warnings.includes(message)) warnings.push(message); };
  let rolloutFiles = 0;
  const unique = new Map<string, ThreadMeta>();
  function visit(directory: string): void {
    let entries;
    try { entries = readdirSync(directory, { withFileTypes: true }); } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      warn(directory === dir && code === 'ENOENT' ? 'Sessions directory is missing; usage is unverified'
        : directory === dir && code === 'ENOTDIR' ? 'Sessions path is not a directory; usage is unverified'
        : 'Cannot read sessions directory; discovery is incomplete');
      return;
    }
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) visit(file);
      else if (entry.isFile() && entry.name.startsWith('rollout-') && entry.name.endsWith('.jsonl')) {
        rolloutFiles++;
        let readFailed = false;
        const meta = readMeta(file, () => { readFailed = true; warn('Cannot read rollout metadata; discovery is incomplete'); });
        if (!meta && !readFailed) warn('Invalid session metadata was skipped; discovery is incomplete');
        if (meta && !unique.has(meta.id)) unique.set(meta.id, meta);
      }
    }
  }
  visit(dir);
  if (rolloutFiles === 0 && warnings.length === 0) warn('No rollout files found; usage is unverified');
  else if (rolloutFiles > 0 && unique.size === 0) warn('No valid session metadata found; usage is unverified');
  function rootId(meta: ThreadMeta): string {
    if (meta.sessionId) return meta.sessionId;
    let current = meta; const seen = new Set<string>();
    while (current.parentThreadId && unique.has(current.parentThreadId) && !seen.has(current.id)) {
      seen.add(current.id); current = unique.get(current.parentThreadId)!;
    }
    return current.parentThreadId && !unique.has(current.parentThreadId) ? current.parentThreadId : current.id;
  }
  const grouped = new Map<string, ThreadMeta[]>();
  for (const meta of unique.values()) {
    const id = rootId(meta); const group = grouped.get(id) ?? []; group.push(meta); grouped.set(id, group);
  }
  const beforeSince = new Map(grouped);
  for (const [id, group] of grouped) {
    group.sort((a, b) => a.id === id ? -1 : b.id === id ? 1 : (a.started ?? '').localeCompare(b.started ?? '') || a.id.localeCompare(b.id));
    const start = group.find(m => m.id === id)?.started ?? group[0]?.started;
    const startMillis = start ? Date.parse(start) : NaN;
    if (options.since && (!Number.isFinite(startMillis) || new Date(startMillis).toISOString().slice(0, 10) < options.since)) grouped.delete(id);
  }
  return { groups: grouped, beforeSince, warnings };
}
export function parseTokens(value: unknown): TokenUsage {
  const input = object(value);
  return Object.fromEntries(TOKEN_KEYS.map(key => [key, typeof input[key] === 'number' && Number.isSafeInteger(input[key]) && input[key] >= 0 ? input[key] : null])) as unknown as TokenUsage;
}
export function addTokens(a: TokenUsage, b: TokenUsage): TokenUsage {
  return Object.fromEntries(TOKEN_KEYS.map(key => [key, a[key] === null || b[key] === null || !Number.isSafeInteger(a[key]! + b[key]!) ? null : a[key]! + b[key]!])) as unknown as TokenUsage;
}
export function zeroTokens(): TokenUsage { return { input_tokens: 0, cached_input_tokens: 0, output_tokens: 0, reasoning_output_tokens: 0, total_tokens: 0 }; }
export async function analyzeThread(meta: ThreadMeta): Promise<ThreadReport> {
  const result: ThreadReport = { ...meta, model: null, effort: null, ended: meta.started, perModel: {}, responses: {}, rateFirst: null, rateLast: null, rateFirstAt: null, rateLastAt: null, warnings: [], contexts: [], evidenceComplete: false };
  const warn = (message: string): void => { if (!result.warnings.includes(message)) result.warnings.push(message); };
  const contexts = new Map<string, Context>();
  const ownTurns = new Set<string>();
  let recordCount = 0;
  const addRecord = (model: string, usage: TokenUsage): void => {
    const previous = Object.hasOwn(result.perModel, model) ? result.perModel[model] : undefined;
    const summed = previous ? addTokens(previous, usage) : usage;
    if (previous && TOKEN_KEYS.some(key => previous[key] !== null && usage[key] !== null && summed[key] === null)) warn('Token counter overflow; totals are unverified');
    Object.defineProperty(result.perModel, model, { value: summed, enumerable: true, writable: true, configurable: true });
    const count = Object.hasOwn(result.responses, model) ? result.responses[model]! : 0;
    Object.defineProperty(result.responses, model, { value: count + 1, enumerable: true, writable: true, configurable: true });
  };
  const seenResponses = new Set<string>();
  let cumulative: TokenUsage | null = null;
  let latestContext: Context | null = null;
  let foundOwnContext = false;
  const stream = createReadStream(meta.file, { encoding: 'utf8' });
  const lines = createInterface({ input: stream, crlfDelay: Infinity });
  try {
    for await (const line of lines) {
      if (!line.trim()) continue;
      let row: ObjectValue;
      try { row = object(JSON.parse(line)); } catch { warn('Malformed JSONL line; evidence is incomplete'); continue; }
      const timestamp = text(row.timestamp);
      if (timestamp && Number.isFinite(Date.parse(timestamp)) && (!result.ended || timestamp > result.ended)) result.ended = timestamp;
      const payload = object(row.payload);
      if (row.type === 'turn_context') {
        const settings = object(object(payload.collaboration_mode).settings);
        const ctx: Context = { turnId: text(payload.turn_id), model: text(payload.model) ?? text(settings.model), effort: text(payload.effort) ?? text(settings.reasoning_effort), timestamp };
        result.contexts.push(ctx); latestContext = ctx;
        if (ctx.turnId) contexts.set(ctx.turnId, ctx);
        result.model = ctx.model; result.effort = ctx.effort;
      } else if (row.type === 'token_usage_record' || (row.type === 'event_msg' && payload.type === 'token_usage_record')) {
        const threadId = text(payload.thread_id);
        if (threadId && threadId !== meta.id) continue;
        const responseId = text(payload.response_id);
        if (responseId && seenResponses.has(responseId)) continue;
        if (responseId) seenResponses.add(responseId); else warn('Token record has no response ID; duplicate detection is incomplete');
        if (!threadId) warn('Token record has no thread ID; ownership is unverified');
        const usage = parseTokens(payload.usage);
        if (usage.input_tokens !== null && usage.cached_input_tokens !== null && usage.cached_input_tokens > usage.input_tokens) {
          warn('Cached input exceeds input tokens; counters are unverified'); usage.cached_input_tokens = null;
        }
        if (usage.reasoning_output_tokens !== null && usage.output_tokens !== null && usage.reasoning_output_tokens > usage.output_tokens) {
          warn('Reasoning output exceeds output tokens; counters are unverified'); usage.reasoning_output_tokens = null;
        }
        if (TOKEN_KEYS.some(key => usage[key] === null)) warn('Token fields are missing or invalid');
        const turnId = text(payload.turn_id);
        const active = turnId ? contexts.get(turnId) : latestContext;
        addRecord(text(payload.model) ?? active?.model ?? 'unknown', usage);
        recordCount++;
        if (!active?.model && !text(payload.model)) warn('Token model attribution is unverified');
        if (threadId === meta.id && turnId) ownTurns.add(turnId);
        if (threadId === meta.id && turnId && contexts.has(turnId)) foundOwnContext = true;
      } else if (row.type === 'event_msg' && payload.type === 'token_count') {
        const total = object(payload.info).total_token_usage;
        if (total !== undefined && total !== null) cumulative = parseTokens(total);
        if (payload.rate_limits && typeof payload.rate_limits === 'object') {
          const rate = object(payload.rate_limits);
          if (!result.rateFirst) { result.rateFirst = rate; result.rateFirstAt = timestamp; }
          result.rateLast = rate; result.rateLastAt = timestamp;
        }
      }
    }
  } catch (error) { warn(`Cannot read rollout: ${(error as Error).message}`); }
  finally { lines.close(); stream.destroy(); }
  if (recordCount === 0 && cumulative) {
    const models = new Set(result.contexts.map(ctx => ctx.model).filter(Boolean));
    const model = models.size === 1 ? result.model ?? 'unknown' : 'unknown';
    Object.defineProperty(result.perModel, model, { value: cumulative, enumerable: true, writable: true, configurable: true });
    if (models.size > 1) warn('Cumulative usage cannot be attributed across multiple models');
    if (cumulative.input_tokens !== null && cumulative.cached_input_tokens !== null && cumulative.cached_input_tokens > cumulative.input_tokens) {
      cumulative.cached_input_tokens = null; warn('Cached input exceeds input tokens; counters are unverified');
    }
    if (cumulative.reasoning_output_tokens !== null && cumulative.output_tokens !== null && cumulative.reasoning_output_tokens > cumulative.output_tokens) {
      cumulative.reasoning_output_tokens = null; warn('Reasoning output exceeds output tokens; counters are unverified');
    }
    if (TOKEN_KEYS.some(key => cumulative![key] === null)) warn('Token fields are missing or invalid');
  }
  if (recordCount > 0 && cumulative) {
    const counted = Object.values(result.perModel).reduce(addTokens, zeroTokens());
    if (TOKEN_KEYS.some(key => cumulative![key] !== null && counted[key] !== null && cumulative![key] !== counted[key])) {
      warn('Response records differ from cumulative usage; totals may be incomplete');
    }
  }
  if (recordCount === 0 && !cumulative) warn('No token usage evidence');
  if (!result.model || !result.effort) warn('Model or reasoning effort is unverified');
  if (meta.parentThreadId && result.contexts.length > 0 && !foundOwnContext) warn('Child context ownership is unverified');
  if (meta.parentThreadId) {
    if (ownTurns.size > 0) result.contexts = result.contexts.filter(context => context.turnId !== null && ownTurns.has(context.turnId));
  }
  result.evidenceComplete = result.warnings.length === 0;
  return result;
}
