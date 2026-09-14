// Fingerprints record ownership, not just content equality. Reject unknown targets.
import path from 'node:path';
import { BatonError, ROLE_NAMES } from '../profile/types.ts';
import type { Baseline } from './install.ts';
import { atomicWrite, readSafeText } from './safety.ts';

export interface Fingerprint {
  codebaton: string;
  profile: string;
  generatedAt: string;
  /** Relative to the explicitly selected project root or home directory. */
  artifacts: Record<string, { sha256: string }>;
}

function defaultPaths(root: string): string[] {
  return ['AGENTS.md', '.codex/config.toml', ...ROLE_NAMES.map((r) => `.codex/agents/${r}.toml`),
    '.agents/skills/baton-orchestrator/SKILL.md'].map((rel) => path.resolve(root, rel));
}

export function readBaseline(file: string, root: string, allowedPaths: readonly string[] = defaultPaths(root)): Baseline {
  const text = readSafeText(file);
  if (text === null) return {};
  let raw: unknown;
  try { raw = JSON.parse(text); }
  catch { throw new BatonError(`Invalid fingerprint JSON: ${file}`); }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new BatonError(`Invalid fingerprint: ${file}`);
  const fp = raw as Record<string, unknown>;
  if (typeof fp.codebaton !== 'string' || typeof fp.profile !== 'string' || typeof fp.generatedAt !== 'string' ||
      !Number.isFinite(Date.parse(fp.generatedAt)) || !fp.artifacts || typeof fp.artifacts !== 'object' || Array.isArray(fp.artifacts)) {
    throw new BatonError(`Invalid fingerprint schema: ${file}`);
  }
  const allowed = new Set(allowedPaths.map((p) => path.resolve(p)));
  const out: Baseline = {};
  for (const [rel, rawEntry] of Object.entries(fp.artifacts)) {
    const absolute = path.resolve(root, rel);
    // Explicit global CODEX_HOME can lie outside home. Only that exact allowlisted
    // target is accepted; arbitrary ../ entries and absolute keys never are.
    if (path.isAbsolute(rel) || rel !== path.relative(root, absolute) || !allowed.has(absolute)) {
      throw new BatonError(`Unsafe fingerprint artifact path: ${rel}`);
    }
    if (!rawEntry || typeof rawEntry !== 'object' || Array.isArray(rawEntry) ||
        typeof (rawEntry as Record<string, unknown>).sha256 !== 'string' ||
        !/^[a-f0-9]{64}$/.test((rawEntry as { sha256: string }).sha256)) {
      throw new BatonError(`Invalid fingerprint hash: ${rel}`);
    }
    out[absolute] = (rawEntry as { sha256: string }).sha256;
  }
  return out;
}

export function writeFingerprint(file: string, root: string, baseline: Baseline, meta: { codebaton: string; profile: string }, expected?: string | null): void {
  const artifacts: Fingerprint['artifacts'] = {};
  for (const abs of Object.keys(baseline).sort()) artifacts[path.relative(root, abs)] = { sha256: baseline[abs]! };
  const fp: Fingerprint = { ...meta, generatedAt: new Date().toISOString(), artifacts };
  atomicWrite(file, `${JSON.stringify(fp, null, 2)}\n`, expected === undefined ? readSafeText(file) : expected);
}
