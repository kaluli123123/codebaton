// Filesystem guards for generated files. System temp aliases are trusted on macOS;
// project symlinks are not. This is not a sandbox against hostile concurrent renames.
import { constants, closeSync, fstatSync, linkSync, lstatSync, mkdirSync, openSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { isUtf8 } from 'node:buffer';
import path from 'node:path';
import { BatonError } from '../profile/types.ts';

export interface PathInspection {
  kind: 'absent' | 'file' | 'directory' | 'symlink' | 'unsafe';
  reason?: string;
}

export function inspectPath(file: string): PathInspection {
  const absolute = path.resolve(file);
  const parts = absolute.slice(path.parse(absolute).root.length).split(path.sep).filter(Boolean);
  let current = path.parse(absolute).root;
  for (let i = 0; i < parts.length; i++) {
    current = path.join(current, parts[i]!);
    let st;
    try { st = lstatSync(current); }
    catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return { kind: 'absent' };
      return { kind: 'unsafe', reason: `Cannot inspect ${current}: ${(error as Error).message}` };
    }
    const leaf = i === parts.length - 1;
    if (st.isSymbolicLink()) {
      if (!leaf && process.platform === 'darwin' && (current === '/tmp' || current === '/var')) continue;
      return { kind: leaf ? 'symlink' : 'unsafe', reason: `Symlink at ${current}` };
    }
    if (!leaf && !st.isDirectory()) return { kind: 'unsafe', reason: `Not a directory: ${current}` };
    if (leaf) {
      if (st.isFile()) return { kind: 'file' };
      if (st.isDirectory()) return { kind: 'directory' };
      return { kind: 'unsafe', reason: `Not a regular file: ${current}` };
    }
  }
  return { kind: 'directory' };
}

export function assertSafePath(file: string): void {
  const state = inspectPath(file);
  if (state.kind === 'unsafe' || state.kind === 'symlink') {
    throw new BatonError(`Unsafe path ${file}: ${state.reason ?? state.kind}`);
  }
}

/** Read only a regular file, without following a leaf symlink. Missing means null. */
export function readSafeText(file: string): string | null {
  assertSafePath(file);
  const state = inspectPath(file);
  if (state.kind === 'absent') return null;
  if (state.kind !== 'file') throw new BatonError(`Not a regular file: ${file}`);
  let fd: number;
  try { fd = openSync(file, constants.O_RDONLY | constants.O_NOFOLLOW); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw new BatonError(`Cannot read ${file}: ${(error as Error).message}`);
  }
  try {
    if (!fstatSync(fd).isFile()) throw new BatonError(`Not a regular file: ${file}`);
    const bytes = readFileSync(fd);
    if (!isUtf8(bytes)) throw new BatonError(`Not valid UTF-8; left unchanged: ${file}`);
    return bytes.toString('utf8');
  } finally { closeSync(fd); }
}

export function assertUnchanged(file: string, expected: string | null): void {
  if (readSafeText(file) !== expected) throw new BatonError(`Changed since preview: ${file}; rerun the command.`);
}

/** Preserve existing bytes on failure and refuse edits made since the preview. */
export function atomicWrite(file: string, text: string, expected: string | null): void {
  assertUnchanged(file, expected);
  const parent = path.dirname(file);
  mkdirSync(parent, { recursive: true });
  assertSafePath(file);
  const temporary = path.join(parent, `.baton-${randomUUID()}.tmp`);
  try {
    const mode = expected === null ? 0o666 : lstatSync(file).mode & 0o777;
    writeFileSync(temporary, text, { encoding: 'utf8', flag: 'wx', mode });
    assertUnchanged(file, expected);
    // An exclusive hard link publishes a complete new file without clobbering a
    // file created after preview. Existing files are replaced atomically.
    if (expected === null) linkSync(temporary, file);
    else renameSync(temporary, file);
  } finally {
    try { unlinkSync(temporary); }
    catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
  }
}
