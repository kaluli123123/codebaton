import { english, type Translator } from '../i18n/index.ts';
import { unlinkSync } from 'node:fs';
import path from 'node:path';
import { createInterface } from 'node:readline/promises';
import { applyClean, planClean, pruneEmptyDirectories } from '../generate/clean.ts';
import { assertUnchanged, readSafeText } from '../generate/safety.ts';
import { BatonError } from '../profile/types.ts';
import { claudeInventory, readClaudeBaseline, resolveClaudePaths, writeClaudeFingerprint } from '../platform/claude.ts';

export interface ClaudeCleanOptions {
  cwd: string;
  global: boolean;
  yes: boolean;
  dryRun: boolean;
  version: string;
  t?: Translator;
  out: (line: string) => void;
}

/** Cleanup uses ownership only; invalid or missing project settings cannot widen its scope. */
export async function runClaudeClean(opts: ClaudeCleanOptions): Promise<number> {
  const t = opts.t ?? english;
  const paths = resolveClaudePaths(opts.cwd, opts.global);
  const text = readSafeText(paths.fingerprintFile);
  if (text === null) {
    opts.out(t('noClaudeFingerprint'));
    return 0;
  }
  const baseline = readClaudeBaseline(paths);
  const steps = planClean(claudeInventory(paths), baseline);
  for (const step of steps) {
    opts.out(`  ${step.action.padEnd(6)} ${path.relative(paths.root, step.artifact.path)}${step.reason ? ` (${step.reason})` : ''}`);
  }
  if (opts.dryRun) {
    opts.out(t('dryRun'));
    return 0;
  }
  if (steps.length && !steps.some((step) => ['delete', 'strip', 'forget'].includes(step.action))) {
    opts.out(t('claudeCleanUnsafe'));
    return 0;
  }
  if (!opts.yes) {
    if (!process.stdin.isTTY) throw new BatonError(t('refuseClean'));
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    try {
      const answer = (await rl.question(t('confirmClaudeClean'))).trim().toLowerCase();
      if (answer !== 'y' && answer !== 'yes') { opts.out(t('aborted')); return 1; }
    } finally { rl.close(); }
  }
  assertUnchanged(paths.fingerprintFile, text);
  const next = applyClean(steps, baseline);
  if (Object.keys(next).length) {
    const meta = JSON.parse(text) as { profile: string };
    writeClaudeFingerprint(paths, next, { codebaton: opts.version, profile: meta.profile }, text);
  } else {
    assertUnchanged(paths.fingerprintFile, text);
    unlinkSync(paths.fingerprintFile);
  }
  const directories = [path.join(paths.layout.claudeDir, 'agents'),
    path.join(paths.layout.claudeDir, 'skills', 'baton-orchestrator'), path.join(paths.layout.claudeDir, 'skills')];
  if (!opts.global) directories.push(paths.layout.claudeDir);
  pruneEmptyDirectories(directories);
  opts.out(t('claudeCleanComplete'));
  return 0;
}
