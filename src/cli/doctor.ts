import { english, type Translator } from '../i18n/index.ts';
import { execFile } from 'node:child_process';
import { inspectInstallation, type Check } from '../check/doctor.ts';
import { analyzeThread, canonicalPath, collectSessions, defaultSessionsDir } from '../usage/rollout.ts';

export interface DoctorOptions {
  cwd: string;
  global: boolean;
  fixed: boolean;
  online: boolean;
  sessionsDir?: string;
  t?: Translator;
  out: (line: string) => void;
}

async function onlineCheck(cwd: string, expected: string | null): Promise<Check> {
  return new Promise((resolve) => {
    execFile(process.env.BATON_CODEX || 'codex', ['doctor', '--json'], {
      cwd, timeout: 45_000, maxBuffer: 2 * 1024 * 1024, encoding: 'utf8',
    }, (error, stdout) => {
      if (error) {
        resolve({ status: 'unverified', subject: 'codex doctor', detail: `probe failed: ${error.message}` });
        return;
      }
      try {
        const report: unknown = JSON.parse(stdout);
        const model = (report as { checks?: Record<string, { details?: { model?: unknown } }> })?.checks?.['config.load']?.details?.model;
        if (typeof model !== 'string' || !model || expected === null) {
          resolve({ status: 'unverified', subject: 'codex doctor', detail: 'effective or declared model is missing' });
        } else if (model !== expected) {
          resolve({ status: 'fail', subject: 'codex doctor', detail: `effective model ${model}, config.toml says ${expected}` });
        } else {
          resolve({ status: 'ok', subject: 'codex doctor', detail: `effective model ${model}; equality does not prove project config loading or trust` });
        }
      } catch {
        resolve({ status: 'unverified', subject: 'codex doctor', detail: 'probe did not return valid JSON evidence' });
      }
    });
  });
}

export async function runDoctor(opts: DoctorOptions): Promise<number> {
  const t = opts.t ?? english;
  const inspection = inspectInstallation(opts.cwd, opts.global, opts.fixed);
  const checks = inspection.checks;
  const emit = (check: Check) => opts.out(`${check.status.padEnd(10)} ${check.subject}${check.detail ? `: ${check.detail}` : ''}`);
  opts.out(t('doctorTitle'));
  if (opts.online) checks.push(await onlineCheck(opts.cwd, inspection.declarations.root?.model ?? null));
  for (const check of checks) emit(check);
  let failed = checks.some((c) => c.status === 'fail');
  if (!opts.fixed) return failed ? 1 : 0;
  opts.out('');
  opts.out(t('fixedComparison'));
  opts.out(t('fixedLimits'));
  const groups = collectSessions(opts.sessionsDir ?? defaultSessionsDir());
  const candidates = [...groups.entries()].filter(([id, metas]) => {
    const root = metas.find((m) => m.id === id && m.role === 'root');
    return root?.cwd != null && canonicalPath(root.cwd) === canonicalPath(opts.cwd);
  });
  candidates.sort(([aId, a], [bId, b]) => {
    const stamp = (id: string, entries: typeof a) => Date.parse(entries.find((m) => m.id === id)?.started ?? '') || 0;
    return stamp(bId, b) - stamp(aId, a);
  });
  const selected = candidates[0];
  if (!selected) {
    emit({ status: 'fail', subject: 'fixed', detail: 'no session logs for this project' });
    return 1;
  }
  opts.out(t('session', { id: selected[0] }));
  opts.out(t('fixedHeader'));
  const seen = new Set<string>();
  const threads = await Promise.all(selected[1].map((meta) => analyzeThread(meta)));
  threads.sort((a, b) => Number(b.role === 'root') - Number(a.role === 'root'));
  for (const thread of threads) {
    const role = thread.role ?? 'unknown';
    seen.add(role);
    const declared = inspection.declarations[role];
    const expected = declared ? `${declared.model ?? 'unverified'} / ${declared.effort ?? 'unverified'}` : 'unverified / unverified';
    const observed = `${thread.model ?? 'unverified'} / ${thread.effort ?? 'unverified'}`;
    const complete = declared?.model && declared.effort && thread.model && thread.effort && thread.warnings.length === 0;
    const otherModels = declared && Object.keys(thread.perModel).some((model) => model !== declared.model);
    const changedContext = declared && thread.contexts.some((context) => context.model !== declared.model || context.effort !== declared.effort);
    const verdict = !complete ? 'unverified' : declared.model === thread.model && declared.effort === thread.effort && !otherModels && !changedContext ? 'match' : 'mismatch';
    opts.out(`${role}${thread.nickname ? ` (${thread.nickname})` : ''}    ${expected}    ${observed}    ${verdict}`);
    if (verdict !== 'match') failed = true;
    for (const warning of thread.warnings) emit({ status: 'unverified', subject: `thread ${thread.id}`, detail: warning });
    if (otherModels) emit({ status: 'fail', subject: `thread ${thread.id}`, detail: 'usage records contain a different or unknown model' });
  }
  for (const role of ['root', 'explorer', 'researcher', 'worker', 'tester', 'reviewer']) {
    if (!seen.has(role)) emit({ status: 'unverified', subject: `role ${role}`, detail: 'not observed in this session' });
  }
  const covered = ['root', 'explorer', 'researcher', 'worker', 'tester', 'reviewer'].filter((role) => seen.has(role)).length;
  opts.out(t('coverage', { count: covered }));
  return failed ? 1 : 0;
}
