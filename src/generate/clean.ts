// Conservative cleanup: only allowlisted, recorded artifacts can be removed.
import { rmdirSync, unlinkSync } from 'node:fs';
import { BatonError } from '../profile/types.ts';
import { sectionOf, sha256, type Baseline } from './install.ts';
import type { Artifact } from './render.ts';
import { assertUnchanged, atomicWrite, inspectPath, readSafeText } from './safety.ts';

export interface CleanStep {
  artifact: Artifact;
  action: 'delete' | 'strip' | 'keep' | 'forget' | 'skip';
  expected?: string;
  next?: string;
  reason?: string;
}

export function planClean(artifacts: Artifact[], baseline: Baseline): CleanStep[] {
  const allowed = new Map(artifacts.map((artifact) => [artifact.path, artifact]));
  return Object.entries(baseline).map(([file, hash]) => {
    const artifact = allowed.get(file);
    if (!artifact) throw new BatonError(`Unsafe cleanup target: ${file}`);
    const state = inspectPath(file);
    if (state.kind === 'absent') return { artifact, action: 'forget' };
    if (state.kind !== 'file') return { artifact, action: 'skip', reason: state.reason ?? state.kind };
    const text = readSafeText(file);
    if (text === null) return { artifact, action: 'forget' };
    if (artifact.kind === 'file') {
      return sha256(text) === hash ? { artifact, action: 'delete', expected: text } : { artifact, action: 'keep' };
    }
    const found = sectionOf(text);
    if (!found) return { artifact, action: 'forget' };
    if (sha256(found.section) !== hash) return { artifact, action: 'keep' };
    return { artifact, action: 'strip', expected: text, next: found.before + found.after };
  });
}

export function applyClean(steps: CleanStep[], baseline: Baseline): Baseline {
  const next = { ...baseline };
  for (const step of steps) {
    if (step.expected !== undefined) assertUnchanged(step.artifact.path, step.expected);
  }
  for (const step of steps) {
    const file = step.artifact.path;
    if (step.action === 'delete') {
      assertUnchanged(file, step.expected!);
      unlinkSync(file);
    } else if (step.action === 'strip') {
      atomicWrite(file, step.next!, step.expected!);
    }
    if (step.action === 'delete' || step.action === 'strip' || step.action === 'forget') delete next[file];
  }
  return next;
}

/** Never recursive. Unrelated files, nonempty directories, and links stay in place. */
export function pruneEmptyDirectories(directories: readonly string[]): void {
  for (const directory of [...new Set(directories)].sort((a, b) => b.length - a.length)) {
    if (inspectPath(directory).kind !== 'directory') continue;
    try { rmdirSync(directory); }
    catch (error) {
      if (!['ENOENT', 'ENOTEMPTY', 'EEXIST'].includes((error as NodeJS.ErrnoException).code ?? '')) throw error;
    }
  }
}
