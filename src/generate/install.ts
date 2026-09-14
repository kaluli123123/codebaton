// Preview-then-write installer. Never overwrites a file the user changed.
import { createHash } from 'node:crypto';
import { BatonError } from '../profile/types.ts';
import { assertUnchanged, atomicWrite, inspectPath, readSafeText } from './safety.ts';
import { SECTION_BEGIN, SECTION_END, type Artifact } from './render.ts';

export type Action =
  | 'create' // target absent
  | 'append' // shared file exists without our section
  | 'update' // target differs but still equals the recorded baseline
  | 'same' // target already has this content
  | 'keep' // target differs and was changed by the user
  | 'skip-symlink'
  | 'skip-not-file'
  | 'skip-unsafe';

export interface Step {
  artifact: Artifact;
  action: Action;
  /** Full file content to write for create/append/update; absent otherwise. */
  next?: string;
  /** Exact full file state observed during preview; null means absent. */
  expected?: string | null;
}

/** artifact path -> sha256 of the content CodeBaton last wrote there. */
export type Baseline = Record<string, string>;

export function sha256(text: string): string {
  return createHash('sha256').update(text).digest('hex');
}

/** Extract exactly one unambiguous managed block, preserving all outside bytes. */
export function sectionOf(text: string): { before: string; section: string; after: string } | null {
  const starts = text.split(SECTION_BEGIN).length - 1;
  const ends = text.split(SECTION_END).length - 1;
  if (starts === 0 && ends === 0) return null;
  const start = text.indexOf(SECTION_BEGIN);
  const endMarker = text.indexOf(SECTION_END);
  if (starts !== 1 || ends !== 1 || endMarker < start) {
    throw new BatonError('Ambiguous CodeBaton section markers; repair them manually before updating or cleaning.');
  }
  const end = endMarker + SECTION_END.length;
  const endWithNewline = text.startsWith('\n', end) ? end + 1 : end;
  return { before: text.slice(0, start), section: text.slice(start, endWithNewline), after: text.slice(endWithNewline) };
}

export function planStep(artifact: Artifact, baseline: Baseline): Step {
  const state = inspectPath(artifact.path);
  if (state.kind === 'symlink') return { artifact, action: 'skip-symlink' };
  if (state.kind === 'unsafe') return { artifact, action: 'skip-unsafe' };
  if (state.kind === 'directory') return { artifact, action: 'skip-not-file' };
  const text = readSafeText(artifact.path);
  if (text === null) return { artifact, action: 'create', next: artifact.content, expected: null };
  const cur = { text };
  const recorded = baseline[artifact.path];

  if (artifact.kind === 'file') {
    if (cur.text === artifact.content) return { artifact, action: 'same' };
    if (recorded !== undefined && sha256(cur.text) === recorded) return { artifact, action: 'update', next: artifact.content, expected: cur.text };
    return { artifact, action: 'keep' };
  }

  const found = sectionOf(cur.text);
  if (!found) {
    const glue = cur.text === '' || cur.text.endsWith('\n') ? (cur.text === '' ? '' : '\n') : '\n\n';
    return { artifact, action: 'append', next: `${cur.text}${glue}${artifact.content}`, expected: cur.text };
  }
  if (found.section === artifact.content) return { artifact, action: 'same' };
  if (recorded !== undefined && sha256(found.section) === recorded) {
    return { artifact, action: 'update', next: `${found.before}${artifact.content}${found.after}`, expected: cur.text };
  }
  return { artifact, action: 'keep' };
}

export function planInstall(artifacts: Artifact[], baseline: Baseline): Step[] {
  return artifacts.map((a) => planStep(a, baseline));
}

export function isWrite(step: Step): boolean {
  return step.next !== undefined;
}

/** Writes every step that has content to write. Returns the baseline to record afterwards. */
export function applyInstall(steps: Step[], previous: Baseline): Baseline {
  const next: Baseline = { ...previous };
  // Check the entire write set before the first mutation, then check each write again.
  for (const step of steps.filter(isWrite)) {
    if (step.expected === undefined) throw new BatonError(`Missing preview state: ${step.artifact.path}`);
    assertUnchanged(step.artifact.path, step.expected);
  }
  for (const step of steps) {
    if (step.next !== undefined) atomicWrite(step.artifact.path, step.next, step.expected!);
    if (step.action === 'create' || step.action === 'append' || step.action === 'update') {
      next[step.artifact.path] = sha256(step.artifact.content);
    }
    // same / keep / skip: the recorded baseline (if any) stays so a later run can still tell
    // "user edited" from "we wrote it".
  }
  return next;
}
