import { english, type Translator } from '../i18n/index.ts';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { atomicWrite, inspectPath, assertSafePath, readSafeText } from '../generate/safety.ts';
import { createUsageReport, type UsageReport } from '../usage/report.ts';
import { addTokens, zeroTokens, type TokenUsage } from '../usage/rollout.ts';

export interface UsageOptions { cwd: string; since?: string; sessionsDir?: string; json: boolean; t?: Translator; out: (line: string) => void; }
function count(value: number | null, t: Translator): string { return value === null ? t('unverified') : value.toLocaleString('en-US'); }
function columns(tokens: TokenUsage, t: Translator): string {
  const fresh = tokens.input_tokens === null || tokens.cached_input_tokens === null ? null : tokens.input_tokens - tokens.cached_input_tokens;
  return [fresh, tokens.cached_input_tokens, tokens.output_tokens, tokens.reasoning_output_tokens, tokens.total_tokens].map((value) => count(value, t)).join('  ');
}
function show(report: UsageReport, out: UsageOptions['out'], t: Translator): void {
  if (report.sessions.length === 0) { out(t('noSessions')); for (const warning of report.warnings) out(`warn  ${warning}`); return; }
  for (const session of report.sessions) {
    out(t('usageSession', { id: session.root }));
    out(t('usageHeader'));
    for (const thread of session.threads) {
      if (!thread.counted) { out(t('excludedThread', { role: String(thread.role), id: thread.id })); continue; }
      const role = `${thread.role ?? t('unverified')}${thread.nickname ? ` (${thread.nickname})` : ''}`;
      const totals = Object.values(thread.perModel).reduce(addTokens, zeroTokens());
      const responses = Object.keys(thread.responses).length ? Object.values(thread.responses).reduce((a, b) => a + b, 0) : null;
      if (Object.keys(thread.perModel).length === 0) for (const key of Object.keys(totals) as Array<keyof TokenUsage>) totals[key] = null;
      out(`${role}  ${thread.model ?? t('unverified')} / ${thread.effort ?? t('unverified')}  ${count(responses, t)}  ${columns(totals, t)}`);
    }
    out(t('modelHeader'));
    for (const [model, value] of Object.entries(session.byModel)) out(`${model}  ${value.threads}  ${count(value.responses, t)}  ${columns(value, t)}  ${value.costUsd === null ? t('unpriced') : `$${value.costUsd.toFixed(6)}`}`);
    const rate = session.rateLimit;
    if (rate) for (const window of [rate.primary, rate.secondary]) {
      if (!window) continue;
      const minutes = window.windowMinutes;
      const label = minutes === null ? t('unverified') : minutes % 1440 === 0 ? `${minutes / 1440}d` : minutes % 60 === 0 ? `${minutes / 60}h` : `${minutes}m`;
      out(t('rateLimit', { plan: rate.plan ?? t('unverified'), window: label, first: count(window.firstUsedPercent, t), used: count(window.usedPercent, t) }));
    }
  }
  const total = report.total;
  out(t('totalTokens', { count: count(total.total_tokens, t) }));
  out(t('cacheRate', { rate: total.cached_input_tokens === null || total.input_tokens === null || total.input_tokens === 0 ? t('unverified') : `${(100 * total.cached_input_tokens / total.input_tokens).toFixed(1)}%` }));
  out(t('usageLimits'));
  for (const warning of report.warnings) out(`warn  ${warning}`);
}
function snapshot(report: UsageReport, cwd: string): void {
  const batonDir = path.join(cwd, '.baton');
  if (inspectPath(batonDir).kind === 'absent') return;
  if (inspectPath(batonDir).kind !== 'directory') { report.warnings.push('Snapshot skipped: .baton is not a safe directory'); return; }
  const directory = path.join(batonDir, 'usage');
  const file = path.join(directory, `${report.generatedAt.slice(0, 10)}.json`);
  try {
    assertSafePath(directory); assertSafePath(file);
    mkdirSync(directory, { recursive: true });
    const state = inspectPath(file);
    if (state.kind !== 'absent' && state.kind !== 'file') { report.warnings.push('Snapshot skipped: target is not a regular file'); return; }
    const previous = state.kind === 'file' ? readSafeText(file) : null;
    atomicWrite(file, `${JSON.stringify(report, null, 2)}\n`, previous);
  } catch (error) { report.warnings.push(`Snapshot skipped: ${(error as Error).message}`); }
}
/** Omitted --since includes all discoverable project sessions. */
export async function runUsage(options: UsageOptions): Promise<number> {
  const report = await createUsageReport(options);
  snapshot(report, options.cwd);
  if (options.json) options.out(JSON.stringify(report, null, 2)); else show(report, options.out, options.t ?? english);
  return 0;
}
