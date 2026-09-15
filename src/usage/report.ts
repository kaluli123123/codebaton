import path from 'node:path';
import { inspectPath, readSafeText } from '../generate/safety.ts';
import { addTokens, analyzeThread, canonicalPath, discoverSessions, defaultSessionsDir, zeroTokens, type ThreadMeta, type ThreadReport, type TokenUsage } from './rollout.ts';

export interface Price { input: number; cached_input: number; output: number; }
export interface ModelTotal extends TokenUsage { threads: number; responses: number | null; costUsd: number | null; }
export interface Total extends TokenUsage { responses: number | null; costUsd: number | null; }
export interface RateWindow { windowMinutes: number | null; usedPercent: number | null; firstUsedPercent: number | null; }
export interface RateLimit { plan: string | null; primary: RateWindow | null; secondary: RateWindow | null; scope: 'account'; }
export interface SessionReport { root: string; threads: Array<ThreadReport & { counted: boolean }>; byModel: Record<string, ModelTotal>; total: Total; rateLimit: RateLimit | null; }
export interface UsageReport { generatedAt: string; sessions: SessionReport[]; total: Total; warnings: string[]; }
function record(value: unknown): Record<string, unknown> { return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}; }
function number(value: unknown): number | null { return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null; }
function unknownTotal(): Total { return { input_tokens: null, cached_input_tokens: null, output_tokens: null, reasoning_output_tokens: null, total_tokens: null, responses: null, costUsd: null }; }
function sumNullable(a: number | null, b: number | null): number | null { return a === null || b === null ? null : a + b; }
function estimate(tokens: TokenUsage, price?: Price): number | null {
  if (!price || tokens.input_tokens === null || tokens.cached_input_tokens === null || tokens.output_tokens === null || tokens.cached_input_tokens > tokens.input_tokens) return null;
  return ((tokens.input_tokens - tokens.cached_input_tokens) * price.input + tokens.cached_input_tokens * price.cached_input + tokens.output_tokens * price.output) / 1_000_000;
}
function readPrices(cwd: string, warnings: string[]): Record<string, Price> {
  const file = path.join(cwd, '.baton', 'prices.json');
  const state = inspectPath(file);
  if (state.kind === 'absent') return {};
  if (state.kind !== 'file') { warnings.push('Prices were not read: unsafe or non-file path'); return {}; }
  let raw: Record<string, unknown>;
  try { raw = record(JSON.parse(readSafeText(file) ?? '{}')); } catch { warnings.push('Invalid prices.json; all models remain unpriced'); return {}; }
  const prices: Record<string, Price> = Object.create(null) as Record<string, Price>;
  for (const [model, value] of Object.entries(raw)) {
    const entry = record(value); const input = number(entry.input); const cached = number(entry.cached_input); const output = number(entry.output);
    if (input === null || cached === null || output === null) { warnings.push(`Invalid prices for ${model}; model remains unpriced`); continue; }
    prices[model] = { input, cached_input: cached, output };
  }
  return prices;
}
function summarizeRates(threads: ThreadReport[]): RateLimit | null {
  const observed = threads.filter(t => t.rateLast !== null).sort((a, b) => (Date.parse(a.rateLastAt ?? '') || 0) - (Date.parse(b.rateLastAt ?? '') || 0));
  const last = observed.at(-1)?.rateLast;
  if (!last) return null;
  const first = [...observed].sort((a, b) => (Date.parse(a.rateFirstAt ?? '') || 0) - (Date.parse(b.rateFirstAt ?? '') || 0))[0]?.rateFirst;
  function window(key: string): RateWindow | null {
    if (!last![key]) return null;
    const value = record(last![key]); const initial = record(first?.[key]);
    const minutes = number(value.window_minutes);
    return { windowMinutes: minutes, usedPercent: number(value.used_percent), firstUsedPercent: number(initial.window_minutes) === minutes ? number(initial.used_percent) : null };
  }
  return { plan: typeof last.plan_type === 'string' ? last.plan_type : null, primary: window('primary'), secondary: window('secondary'), scope: 'account' };
}
export async function createUsageReport(options: { cwd: string; since?: string; sessionsDir?: string }): Promise<UsageReport> {
  const warnings: string[] = [];
  const prices = readPrices(options.cwd, warnings);
  const report: UsageReport = { generatedAt: new Date().toISOString(), sessions: [], total: { ...zeroTokens(), responses: 0, costUsd: 0 }, warnings };
  const discovery = discoverSessions(options.sessionsDir ?? defaultSessionsDir(), { since: options.since });
  warnings.push(...discovery.warnings);
  const groups = discovery.groups;
  const project = canonicalPath(options.cwd);
  const belongsToProject = ([id, metas]: [string, ThreadMeta[]]): boolean => {
    const meta = metas.find(entry => entry.id === id);
    return !!meta?.cwd && canonicalPath(meta.cwd) === project;
  };
  if (![...groups].some(belongsToProject) && discovery.beforeSince.size > 0) {
    warnings.push([...discovery.beforeSince].some(belongsToProject)
      ? 'No session logs match the since filter for this project; usage is unverified'
      : 'No session logs match this project; usage is unverified');
  }
  for (const [root, metas] of groups) {
    const rootMeta = metas.find(meta => meta.id === root);
    // An orphan child cannot establish that a task belongs to this project.
    if (!rootMeta?.cwd || canonicalPath(rootMeta.cwd) !== project) continue;
    const threads: Array<ThreadReport & { counted: boolean }> = [];
    for (const meta of metas) threads.push({ ...await analyzeThread(meta), counted: meta.role !== 'guardian' && meta.role !== 'guardian_review' });
    const session: SessionReport = { root, threads, byModel: Object.create(null) as Record<string, ModelTotal>, total: { ...zeroTokens(), responses: 0, costUsd: 0 }, rateLimit: summarizeRates(threads.filter(thread => thread.counted)) };
    for (const thread of threads) {
      if (!thread.counted) continue;
      for (const warning of thread.warnings) warnings.push(`${thread.id}: ${warning}`);
      if (Object.keys(thread.perModel).length === 0) {
        session.total = { input_tokens: null, cached_input_tokens: null, output_tokens: null, reasoning_output_tokens: null, total_tokens: null, responses: null, costUsd: null };
      }
      for (const [model, tokens] of Object.entries(thread.perModel)) {
        const previous = session.byModel[model]; const responses = Object.hasOwn(thread.responses, model) ? thread.responses[model]! : null;
        const costUsd = estimate(tokens, prices[model]);
        session.byModel[model] = previous ? { ...addTokens(previous, tokens), threads: previous.threads + 1, responses: sumNullable(previous.responses, responses), costUsd: sumNullable(previous.costUsd, costUsd) } : { ...tokens, threads: 1, responses, costUsd };
        session.total = { ...addTokens(session.total, tokens), responses: sumNullable(session.total.responses, responses), costUsd: sumNullable(session.total.costUsd, costUsd) };
      }
    }
    if (!threads.some(thread => thread.counted)) {
      session.total = unknownTotal();
      warnings.push('No counted token usage evidence in session; usage is unverified');
    }
    report.sessions.push(session);
    report.total = { ...addTokens(report.total, session.total), responses: sumNullable(report.total.responses, session.total.responses), costUsd: sumNullable(report.total.costUsd, session.total.costUsd) };
  }
  if (report.sessions.length === 0) report.total = unknownTotal();
  return report;
}
