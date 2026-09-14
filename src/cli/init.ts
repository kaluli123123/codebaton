import { english, type Translator } from '../i18n/index.ts';
import { realpathSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline/promises';
import { assertUnchanged, atomicWrite, readSafeText } from '../generate/safety.ts';
import { readBaseline, writeFingerprint } from '../generate/fingerprint.ts';
import { applyInstall, isWrite, planInstall, type Step } from '../generate/install.ts';
import { renderArtifacts, type Layout } from '../generate/render.ts';
import { renderConfigToml } from '../generate/toml.ts';
import { applyOverrides, type BatonConfig } from '../profile/config.ts';
import { addCodexConfig, getCodexConfig } from '../profile/document.ts';
import { builtInProfile } from '../profile/index.ts';
import { BatonError } from '../profile/types.ts';

export interface InitOptions {
  profile?: string;
  global: boolean;
  yes: boolean;
  dryRun: boolean;
  cwd: string;
  version: string;
  t?: Translator;
  out: (line: string) => void;
}

export interface Paths {
  root: string;
  batonDir: string;
  layout: Layout;
}

export function resolvePaths(cwd: string, global: boolean): Paths {
  cwd = realpathSync(cwd);
  const home = realpathSync(os.homedir());
  const codexDir = process.env.CODEX_HOME ? path.resolve(process.env.CODEX_HOME) : path.join(home, '.codex');
  if (global) {
    return {
      root: home,
      batonDir: path.join(home, '.baton'),
      layout: { codexDir, agentsDir: path.join(home, '.agents'), projectDir: null },
    };
  }
  return {
    root: cwd,
    batonDir: path.join(cwd, '.baton'),
    layout: { codexDir: path.join(cwd, '.codex'), agentsDir: path.join(cwd, '.agents'), projectDir: cwd },
  };
}

function display(file: string, root: string): string {
  const rel = path.relative(root, file);
  if (rel.startsWith('..')) return file;
  return root === os.homedir() ? `~/${rel}` : rel;
}

const LABEL: Record<Step['action'], string> = {
  create: 'create',
  append: 'append',
  update: 'update',
  same: 'same  ',
  keep: 'keep  ',
  'skip-symlink': 'skip  ',
  'skip-not-file': 'skip  ',
  'skip-unsafe': 'skip  ',
};

function note(step: Step): string {
  switch (step.action) {
    case 'append':
      return ' (CodeBaton section added at the end)';
    case 'update':
      return ' (unchanged since last install; replaced)';
    case 'keep':
      return ' (edited locally; left as is)';
    case 'skip-symlink':
      return ' (symlink; not touched)';
    case 'skip-unsafe':
      return ' (unsafe ancestor path; not touched)';
    case 'skip-not-file':
      return ' (not a regular file; not touched)';
    default:
      return '';
  }
}

async function confirm(question: string): Promise<boolean> {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = (await rl.question(question)).trim().toLowerCase();
    return answer === 'y' || answer === 'yes';
  } finally {
    rl.close();
  }
}

export async function runInit(opts: InitOptions): Promise<number> {
  const t = opts.t ?? english;
  const { root, batonDir, layout } = resolvePaths(opts.cwd, opts.global);
  const configFile = path.join(batonDir, 'baton.yaml');
  const fingerprintFile = path.join(batonDir, 'fingerprint.json');

  let config: BatonConfig | null = null;
  const configText = readSafeText(configFile);
  const fingerprintText = readSafeText(fingerprintFile);
  if (configText !== null) {
    config = getCodexConfig(configText);
    if (config && opts.profile && opts.profile !== config.profile) {
      throw new BatonError(
        `${display(configFile, root)} pins profile "${config.profile}"; --profile ${opts.profile} would loosen it. Edit the file to change profiles.`,
      );
    }
  }
  const profileName = opts.profile ?? config?.profile;
  if (!profileName) throw new BatonError(t('noProfile'));
  const profile = config ? applyOverrides(builtInProfile(profileName), config) : builtInProfile(profileName);

  const nextConfigText = config ? configText! : addCodexConfig(configText, { mode: 'fixed', profile: profile.name });
  const artifacts = renderArtifacts(profile, layout);
  const baseline = readBaseline(fingerprintFile, root, artifacts.map((a) => a.path));
  const steps = planInstall(artifacts, baseline);

  opts.out(t('initTitle', { version: opts.version, profile: profile.name, target: opts.global ? t('globalInstall') : root }));
  for (const step of steps) {
    opts.out(`  ${LABEL[step.action]}  ${display(step.artifact.path, root)}${note(step)}`);
  }
  if (!config) opts.out(`  ${configText === null ? 'create' : 'update'}  ${display(configFile, root)}${configText === null ? '' : ' (Codex settings only)'}`);

  if (opts.global) {
    opts.out('');
    opts.out(t('globalFragment', { path: display(path.join(layout.codexDir, 'config.toml'), root) }));
    opts.out('');
    for (const line of renderConfigToml(profile).split('\n')) opts.out(`    ${line}`);
  }

  const writes = steps.filter(isWrite);
  if (opts.dryRun) {
    opts.out('');
    opts.out(t('previewWrite', { count: writes.length }));
    return 0;
  }
  if (writes.length === 0 && config) {
    opts.out('');
    opts.out(t('nothingToDo'));
    return 0;
  }
  if (!opts.yes) {
    if (!process.stdin.isTTY) {
      throw new BatonError(t('refuseWriteNoninteractive'));
    }
    opts.out('');
    if (!(await confirm(t('confirmWrite', { count: writes.length + (config ? 0 : 1) })))) {
      opts.out(t('abortedWrite'));
      return 1;
    }
  }

  assertUnchanged(configFile, configText);
  assertUnchanged(fingerprintFile, fingerprintText);
  const next = applyInstall(steps, baseline);
  if (!config) {
    atomicWrite(configFile, nextConfigText, configText);
  }
  writeFingerprint(fingerprintFile, root, next, { codebaton: opts.version, profile: profile.name }, fingerprintText);
  opts.out('');
  opts.out(t('wrote', { count: writes.length, path: display(fingerprintFile, root) }));
  const kept = steps.filter((s) => s.action === 'keep');
  if (kept.length > 0) {
    opts.out(t('kept', { count: kept.length }));
  }
  return 0;
}
