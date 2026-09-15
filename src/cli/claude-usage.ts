import { english, type Translator } from '../i18n/index.ts';
import { inspectClaudeTranscripts, type ClaudeTranscriptReport } from '../usage/claude.ts';

export interface ClaudeUsageOptions {
  cwd: string;
  sessionsDir?: string;
  since?: string;
  json?: boolean;
  t?: Translator;
  out?: (line: string) => void;
}

/** Validate CLI-only restrictions before reading any transcript or configuration. */
export function claudeUsageInputError(options: ClaudeUsageOptions): string | null {
  if (options.since !== undefined) return 'Claude usage does not support --since.';
  if (typeof options.sessionsDir !== 'string' || !options.sessionsDir.trim()) return 'Claude usage requires an explicit --sessions-dir.';
  if (process.env.CLAUDE_CONFIG_DIR) return 'Claude usage does not support CLAUDE_CONFIG_DIR; unset it before selecting transcripts.';
  return null;
}

function show(report: ClaudeTranscriptReport, out: (line: string) => void, t: Translator): void {
  const count = (value: number | null): string => value === null ? t('claudeUsageUnverified') : String(value);
  const columns = (counters: ClaudeTranscriptReport['counters']): string => [
    counters.input_tokens, counters.output_tokens, counters.cache_creation_input_tokens, counters.cache_read_input_tokens,
  ].map(count).join('  ');
  out(t('claudeUsageTitle'));
  out(t('claudeUsageScope'));
  const headers = ['claudeUsageInput', 'claudeUsageOutput', 'claudeUsageCacheCreation', 'claudeUsageCacheRead'] as const;
  out(headers.map((key) => t(key)).join('  '));
  out(columns(report.counters));
  for (const row of report.byModel) out(`${row.model ?? t('claudeUsageUnverified')}  ${columns(row.counters)}`);
  out(`integrity: ${report.integrity}`);
  out(t('claudeUsageWarnings', { count: report.warnings.reduce((sum, warning) => sum + warning.count, 0) }));
  for (const warning of report.warnings) out(`${warning.code}: ${warning.count}`);
}

export async function runClaudeUsage(options: ClaudeUsageOptions): Promise<number> {
  const invalid = claudeUsageInputError(options);
  if (invalid) throw new Error(invalid);
  let report: ClaudeTranscriptReport;
  try {
    report = await inspectClaudeTranscripts({ cwd: options.cwd, sessionsDir: options.sessionsDir! });
  } catch {
    throw new Error('Unable to inspect selected Claude transcripts safely.');
  }
  const out = options.out ?? ((line: string) => process.stdout.write(`${line}\n`));
  if (options.json) out(JSON.stringify(report, null, 2));
  else show(report, out, options.t ?? english);
  return 0;
}
