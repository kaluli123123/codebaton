import { realpathSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROLE_NAMES, BatonError } from '../profile/types.ts';
import { readBaseline, type Fingerprint } from '../generate/fingerprint.ts';
import type { Baseline } from '../generate/install.ts';
import type { Artifact } from '../generate/render.ts';
import { atomicWrite, readSafeText } from '../generate/safety.ts';

export type Platform = 'codex' | 'claude';
export function assertPlatform(value: string | undefined): Platform {
  if (value === undefined || value === 'codex') return 'codex';
  if (value === 'claude') return value;
  throw new BatonError(`Unknown platform "${value}". Choose codex or claude.`);
}
export interface ClaudePaths {
  root: string;
  batonDir: string;
  configFile: string;
  fingerprintFile: string;
  layout: { claudeDir: string; projectDir: string | null };
}
export function resolveClaudePaths(cwd: string, global: boolean): ClaudePaths {
  if (process.env.CLAUDE_CONFIG_DIR) throw new BatonError('CLAUDE_CONFIG_DIR is not supported by this adapter yet; refusing to target a different Claude home silently.');
  const root = realpathSync(global ? os.homedir() : cwd);
  const batonDir = path.join(root, '.baton');
  return { root, batonDir, configFile: path.join(batonDir, 'baton.yaml'),
    fingerprintFile: path.join(batonDir, 'fingerprints', 'claude.json'),
    layout: { claudeDir: path.join(root, '.claude'), projectDir: global ? null : root } };
}
/** Static ownership inventory: cleanup never depends on mutable model settings. */
export function claudeInventory(paths: ClaudePaths): Artifact[] {
  const artifacts: Artifact[] = ROLE_NAMES.map((role) => ({ path: path.join(paths.layout.claudeDir, 'agents', `${role}.md`), kind: 'file', content: '' }));
  artifacts.push({ path: path.join(paths.layout.claudeDir, 'skills', 'baton-orchestrator', 'SKILL.md'), kind: 'file', content: '' });
  if (paths.layout.projectDir) artifacts.push({ path: path.join(paths.layout.projectDir, 'CLAUDE.md'), kind: 'section', content: '' });
  return artifacts;
}
export function readClaudeBaseline(paths: ClaudePaths): Baseline {
  const text = readSafeText(paths.fingerprintFile);
  if (text === null) return {};
  let metadata: unknown;
  try { metadata = JSON.parse(text); } catch { throw new BatonError('Invalid Claude fingerprint JSON'); }
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata) ||
      (metadata as Record<string, unknown>).schemaVersion !== 1 || (metadata as Record<string, unknown>).platform !== 'claude') {
    throw new BatonError('Invalid Claude fingerprint: expected schemaVersion 1 and platform claude');
  }
  return readBaseline(paths.fingerprintFile, paths.root, claudeInventory(paths).map((artifact) => artifact.path));
}
export function writeClaudeFingerprint(paths: ClaudePaths, baseline: Baseline, meta: { codebaton: string; profile: string }, expected: string | null): void {
  const allowed = new Set(claudeInventory(paths).map((artifact) => artifact.path));
  const artifacts: Fingerprint['artifacts'] = {};
  for (const file of Object.keys(baseline).sort()) {
    const hash = baseline[file]!;
    if (!allowed.has(file) || !/^[a-f0-9]{64}$/.test(hash)) throw new BatonError(`Unsafe Claude fingerprint artifact: ${file}`);
    artifacts[path.relative(paths.root, file)] = { sha256: hash };
  }
  const fingerprint = { schemaVersion: 1, platform: 'claude', ...meta, generatedAt: new Date().toISOString(), artifacts };
  atomicWrite(paths.fingerprintFile, `${JSON.stringify(fingerprint, null, 2)}\n`, expected);
}
