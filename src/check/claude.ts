import { english, type Translator } from '../i18n/index.ts';
import path from 'node:path';
import { parse } from 'yaml';
import { sectionOf, sha256 } from '../generate/install.ts';
import { readSafeText } from '../generate/safety.ts';
import { claudeInventory, readClaudeBaseline, resolveClaudePaths } from '../platform/claude.ts';
import { getClaudeConfig } from '../profile/document.ts';
import { assertClaudeEffort, isClaudeModelPin, resolveClaudeRoles } from '../profile/claude.ts';
import { ROLE_NAMES } from '../profile/types.ts';

export interface ClaudeDoctorOptions { cwd: string; global: boolean; t?: Translator; out: (line: string) => void }

function requiredText(file: string): string {
  const text = readSafeText(file);
  if (text === null) throw new Error(`Missing file: ${file}`);
  return text;
}

/** Parse the file on disk, not a regenerated approximation of its declarations. */
export function inspectClaudeFrontmatter(text: string): { fields: Record<string, unknown>; body: string } {
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)([\s\S]*)$/.exec(text);
  if (!match) throw new Error('Missing or malformed YAML frontmatter');
  const fields: unknown = parse(match[1]!);
  if (!fields || typeof fields !== 'object' || Array.isArray(fields)) throw new Error('Frontmatter must be a mapping');
  if (!match[2]!.trim()) throw new Error('Role instructions must be non-empty');
  return { fields: fields as Record<string, unknown>, body: match[2]! };
}

export function runClaudeDoctor(opts: ClaudeDoctorOptions): number {
  const t = opts.t ?? english;
  const paths = resolveClaudePaths(opts.cwd, opts.global);
  let failed = false;
  const emit = (status: string, subject: string, detail: string) => {
    opts.out(`${status.padEnd(10)} ${subject}: ${detail}`);
    if (status === 'fail') failed = true;
  };
  opts.out(t('claudeDoctorTitle'));
  let config;
  try {
    config = getClaudeConfig(requiredText(paths.configFile));
    if (!config) throw new Error('No platforms.claude configuration');
  } catch (error) {
    emit('fail', 'settings', (error as Error).message);
    return 1;
  }
  const fixed = config.mode === 'fixed';
  const expectedRoles = resolveClaudeRoles(config);
  for (const role of ROLE_NAMES) {
    try {
      const { fields } = inspectClaudeFrontmatter(requiredText(path.join(paths.layout.claudeDir, 'agents', `${role}.md`)));
      for (const field of Object.keys(fields)) {
        if (!['name', 'description', 'model', 'effort', 'tools'].includes(field)) throw new Error(`Unsupported CodeBaton role field: ${field}`);
      }
      if (fields.name !== role) throw new Error(`name must be "${role}"`);
      if (typeof fields.description !== 'string' || !fields.description.trim()) throw new Error('description must be a non-empty string');
      const model = fields.model;
      if (model !== undefined && (typeof model !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._:/-]*$/.test(model))) {
        throw new Error('model must be a plain model id or a supported alias');
      }
      if (fixed && (typeof model !== 'string' || !isClaudeModelPin(model))) {
        throw new Error('Fixed requires an explicit model ID, not an alias or inherit');
      }
      const effort = fields.effort;
      if (effort !== undefined) assertClaudeEffort(effort);
      if (fixed && effort === undefined) throw new Error('Fixed requires an explicit effort');
      if (fields.tools !== undefined && (!Array.isArray(fields.tools) ||
          !fields.tools.every((tool) => typeof tool === 'string' && tool.trim()))) {
        throw new Error('tools must be an array of non-empty tool names');
      }
      const expected = expectedRoles.find((entry) => entry.name === role)!;
      if (model !== expected.model || effort !== expected.effort ||
          JSON.stringify(fields.tools) !== JSON.stringify(expected.tools)) {
        emit(fixed ? 'fail' : 'warn', `declaration ${role}`, 'model, effort or tools differ from platforms.claude settings');
      }
      emit('ok', `role ${role}`, `${model ?? 'unspecified (native defaults)'} / ${effort ?? 'inherited effort'} (declared only)`);
    } catch (error) { emit('fail', `role ${role}`, (error as Error).message); }
  }
  const artifacts = claudeInventory(paths);
  for (const artifact of artifacts.filter((a) => a.kind === 'section' || a.path.endsWith('SKILL.md'))) {
    try {
      const text = requiredText(artifact.path);
      if (artifact.kind === 'section') {
        if (!sectionOf(text)) throw new Error('CodeBaton managed block is missing');
      } else {
        const { fields } = inspectClaudeFrontmatter(text);
        if (fields.name !== 'baton-orchestrator' || typeof fields.description !== 'string' || !fields.description.trim()) {
          throw new Error('Skill requires its CodeBaton name and description');
        }
      }
      emit('ok', path.relative(paths.root, artifact.path), 'content present');
    } catch (error) { emit('fail', path.relative(paths.root, artifact.path), (error as Error).message); }
  }
  try {
    const fingerprintText = requiredText(paths.fingerprintFile);
    const baseline = readClaudeBaseline(paths);
    const meta = JSON.parse(fingerprintText) as { profile: string };
    if (meta.profile !== config.profile) throw new Error('Fingerprint profile does not match platforms.claude.profile');
    for (const artifact of artifacts) {
      const subject = `baseline ${path.relative(paths.root, artifact.path)}`;
      try {
        const text = requiredText(artifact.path);
        const content = artifact.kind === 'section' ? sectionOf(text)?.section : text;
        if (content === undefined || baseline[artifact.path] === undefined || sha256(content) !== baseline[artifact.path]) {
          throw new Error('edited or unowned; does not match installation baseline');
        }
        emit('ok', subject, 'matches ownership baseline');
      } catch (error) { emit(fixed ? 'fail' : 'warn', subject, (error as Error).message); }
    }
  } catch (error) { emit('fail', 'baseline', (error as Error).message); }
  emit('unverified', 'runtime', t('claudeRuntimeLimit'));
  emit('unverified', 'root', t('claudeRootLimit'));
  emit('unverified', 'permissions', t('permissionLimit'));
  emit('unverified', 'model overrides', t('claudeOverrideLimit'));
  return failed ? 1 : 0;
}
