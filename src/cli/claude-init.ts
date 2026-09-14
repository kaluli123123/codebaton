import { english } from '../i18n/index.ts';
import path from 'node:path';
import { createInterface } from 'node:readline/promises';
import { applyInstall, isWrite, planInstall } from '../generate/install.ts';
import { assertUnchanged, atomicWrite, readSafeText } from '../generate/safety.ts';
import { renderClaudeArtifacts } from '../generate/claude.ts';
import { addClaudeConfig, getClaudeConfig } from '../profile/document.ts';
import type { ClaudeConfig } from '../profile/claude.ts';
import { BatonError } from '../profile/types.ts';
import { readClaudeBaseline, resolveClaudePaths, writeClaudeFingerprint } from '../platform/claude.ts';
import type { InitOptions } from './init.ts';

export async function runClaudeInit(opts: InitOptions): Promise<number> {
  const t = opts.t ?? english;
  const paths = resolveClaudePaths(opts.cwd, opts.global);
  const configText = readSafeText(paths.configFile);
  const fingerprintText = readSafeText(paths.fingerprintFile);
  const selected = configText === null ? null : getClaudeConfig(configText);
  if (opts.profile && opts.profile !== (selected?.profile ?? 'native')) {
    throw new BatonError(t('claudeProfile'));
  }
  const config: ClaudeConfig = selected ?? { mode: 'auto', profile: 'native' };
  const artifacts = renderClaudeArtifacts(config, paths.layout);
  const baseline = readClaudeBaseline(paths);
  const steps = planInstall(artifacts, baseline);
  const nextConfigText = selected ? configText! : addClaudeConfig(configText, config);
  opts.out(t('claudeInitTitle', { version: opts.version, profile: config.profile, target: opts.global ? t('globalInstall') : paths.root }));
  for (const step of steps) opts.out(`  ${step.action.padEnd(13)} ${path.relative(paths.root, step.artifact.path)}`);
  if (!selected) opts.out(`  ${configText === null ? 'create' : 'update'} .baton/baton.yaml (Claude settings only)`);
  opts.out(t('claudeUntouched'));
  opts.out(t('claudeUnverified'));
  const writes = steps.filter(isWrite);
  if (opts.dryRun) { opts.out(t('previewClaudeWrite', { count: writes.length })); return 0; }
  if (writes.length === 0 && selected) { opts.out(t('nothingToDo')); return 0; }
  if (!opts.yes) {
    if (!process.stdin.isTTY) throw new BatonError(t('refuseWrite'));
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    try {
      const answer = (await rl.question(t(selected ? 'confirmClaudeWrite' : 'confirmClaudeSettings'))).trim().toLowerCase();
      if (answer !== 'y' && answer !== 'yes') { opts.out(t('aborted')); return 1; }
    } finally { rl.close(); }
  }
  assertUnchanged(paths.configFile, configText);
  assertUnchanged(paths.fingerprintFile, fingerprintText);
  const next = applyInstall(steps, baseline);
  if (!selected) atomicWrite(paths.configFile, nextConfigText, configText);
  writeClaudeFingerprint(paths, next, { codebaton: opts.version, profile: config.profile }, fingerprintText);
  opts.out(t('claudeWrote', { count: writes.length }));
  return 0;
}
