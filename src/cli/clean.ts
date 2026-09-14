import { english, type Translator } from '../i18n/index.ts';
import { unlinkSync } from 'node:fs';
import path from 'node:path';
import { createInterface } from 'node:readline/promises';
import { applyClean, planClean, pruneEmptyDirectories } from '../generate/clean.ts';
import { readBaseline, writeFingerprint } from '../generate/fingerprint.ts';
import { renderArtifacts } from '../generate/render.ts';
import { assertUnchanged, readSafeText } from '../generate/safety.ts';
import { builtInProfile } from '../profile/index.ts';
import { BatonError } from '../profile/types.ts';
import { resolvePaths } from './init.ts';

export interface CleanOptions {
  cwd: string;
  global: boolean;
  yes: boolean;
  dryRun: boolean;
  version: string;
  t?: Translator;
  out: (line: string) => void;
}

export async function runClean(opts: CleanOptions): Promise<number> {
  const t = opts.t ?? english;
  const { root, batonDir, layout } = resolvePaths(opts.cwd, opts.global);
  const fingerprintFile = path.join(batonDir, 'fingerprint.json');
  const fingerprintText = readSafeText(fingerprintFile);
  if (fingerprintText === null) {
    opts.out(t('noFingerprint'));
    return 0;
  }
  // Cleanup ownership does not depend on the current YAML profile or overrides.
  const artifacts = renderArtifacts(builtInProfile('pro'), layout);
  const baseline = readBaseline(fingerprintFile, root, artifacts.map((a) => a.path));
  const steps = planClean(artifacts, baseline);
  for (const step of steps) {
    opts.out(`  ${step.action.padEnd(6)} ${path.relative(root, step.artifact.path)}${step.reason ? ` (${step.reason})` : ''}`);
  }
  if (opts.dryRun) {
    opts.out(t('dryRun'));
    return 0;
  }
  const changed = steps.some((s) => ['delete', 'strip', 'forget'].includes(s.action)) || steps.length === 0;
  if (!changed) {
    opts.out(t('cleanUnsafe'));
    return 0;
  }
  if (!opts.yes) {
    if (!process.stdin.isTTY) throw new BatonError(t('refuseClean'));
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    try {
      const answer = (await rl.question(t('confirmClean'))).trim().toLowerCase();
      if (answer !== 'y' && answer !== 'yes') { opts.out(t('aborted')); return 1; }
    } finally { rl.close(); }
  }
  assertUnchanged(fingerprintFile, fingerprintText);
  const next = applyClean(steps, baseline);
  if (Object.keys(next).length > 0) {
    const meta = JSON.parse(fingerprintText) as { profile: string };
    writeFingerprint(fingerprintFile, root, next, { codebaton: opts.version, profile: meta.profile }, fingerprintText);
  } else {
    assertUnchanged(fingerprintFile, fingerprintText);
    unlinkSync(fingerprintFile);
  }
  const directories = [path.join(layout.codexDir, 'agents'), path.join(layout.agentsDir, 'skills', 'baton-orchestrator'),
    path.join(layout.agentsDir, 'skills')];
  if (!opts.global) directories.push(layout.codexDir, layout.agentsDir);
  pruneEmptyDirectories(directories);
  opts.out(t('cleanComplete'));
  return 0;
}
