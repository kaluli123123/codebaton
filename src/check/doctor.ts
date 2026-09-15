import path from 'node:path';
import { parse } from 'smol-toml';
import { resolvePaths } from '../cli/init.ts';
import { renderArtifacts } from '../generate/render.ts';
import { sectionOf, sha256 } from '../generate/install.ts';
import { readSafeText } from '../generate/safety.ts';
import { applyOverrides } from '../profile/config.ts';
import { getCodexConfig } from '../profile/document.ts';
import { builtInProfile } from '../profile/index.ts';
import { assertEffort, assertModelId, ROLE_NAMES } from '../profile/types.ts';

export type Status = 'ok' | 'warn' | 'fail' | 'unverified';
export interface Check { status: Status; subject: string; detail: string }
export interface Declaration { model: string | null; effort: string | null }
export interface Inspection {
  checks: Check[];
  declarations: Record<string, Declaration>;
  baselineIntact: boolean;
}

function read(file: string): string {
  const text = readSafeText(file);
  if (text === null) throw new Error(`Missing file: ${file}`);
  return text;
}

export function inspectInstallation(cwd: string, global: boolean, fixed: boolean): Inspection {
  const { root, batonDir, layout } = resolvePaths(cwd, global);
  const checks: Check[] = [];
  const declarations: Record<string, Declaration> = Object.create(null);
  const add = (status: Status, subject: string, detail = '') => checks.push({ status, subject, detail });
  let config;
  let profile;
  try {
    config = getCodexConfig(read(path.join(batonDir, 'baton.yaml')));
    if (!config) throw new Error('No Codex settings in baton.yaml');
    profile = applyOverrides(builtInProfile(config.profile), config);
  } catch (error) {
    add('fail', 'settings', `${(error as Error).message}. Run baton init --profile pro to initialize.`);
    return { checks, declarations, baselineIntact: false };
  }
  const mustPin = fixed || config.mode === 'fixed';
  const configFile = path.join(layout.codexDir, 'config.toml');
  try {
    const toml = parse(read(configFile));
    const model = toml.model === undefined && !mustPin ? null : assertModelId(toml.model, 'root');
    const effort = toml.model_reasoning_effort === undefined && !mustPin ? null : assertEffort(toml.model_reasoning_effort, 'root');
    declarations.root = { model, effort };
    add('ok', 'root', `${model ?? 'inherited'} / ${effort ?? 'inherited'}`);
    const agents = toml.agents as Record<string, unknown> | undefined;
    if (agents?.enabled === false) add('warn', 'agents', 'enabled = false disables subagents');
  } catch (error) {
    add(global && !fixed ? 'unverified' : 'fail', 'root', (error as Error).message);
  }
  for (const role of ROLE_NAMES) {
    try {
      const toml = parse(read(path.join(layout.codexDir, 'agents', `${role}.toml`)));
      const errors: string[] = [];
      for (const field of ['name', 'description', 'developer_instructions']) {
        if (typeof toml[field] !== 'string' || !(toml[field] as string).trim()) errors.push(`${field} must be a non-empty string`);
      }
      if (toml.name !== role) errors.push(`name must be "${role}"`);
      let model: string | null = null;
      let effort: string | null = null;
      try { if (mustPin || toml.model !== undefined) model = assertModelId(toml.model, role); }
      catch (error) { errors.push((error as Error).message); }
      try { if (mustPin || toml.model_reasoning_effort !== undefined) effort = assertEffort(toml.model_reasoning_effort, role); }
      catch (error) { errors.push((error as Error).message); }
      declarations[role] = { model, effort };
      add(errors.length ? 'fail' : 'ok', `role ${role}`, errors.length ? errors.join('; ') : `${model ?? 'inherited'} / ${effort ?? 'inherited'}`);
    } catch (error) { add('fail', `role ${role}`, (error as Error).message); }
  }
  const compare = (subject: string, actual: Declaration | undefined, expected: Declaration) => {
    if (!actual) return;
    for (const [key, field] of [['model', 'model'], ['effort', 'model_reasoning_effort']] as const) {
      if (actual[key] !== null && actual[key] !== expected[key]) {
        add(fixed ? 'fail' : 'warn', subject,
          `YAML-vs-native drift: ${field} expected ${JSON.stringify(expected[key])}, actual ${JSON.stringify(actual[key])}`);
      }
    }
  };
  // Global config.toml is user-managed, not a generated profile artifact.
  if (!global) compare('root', declarations.root, profile.root);
  for (const role of profile.roles) compare(`role ${role.name}`, declarations[role.name], role);
  const artifacts = renderArtifacts(profile, layout);
  for (const artifact of artifacts.filter((a) => a.path.endsWith('SKILL.md') || a.kind === 'section')) {
    const subject = artifact.kind === 'section' ? 'AGENTS.md' : 'skill';
    try {
      const text = read(artifact.path);
      if (artifact.kind === 'section' ? !sectionOf(text) : !text.trim()) throw new Error('CodeBaton content is missing');
      add('ok', subject);
    } catch (error) { add('fail', subject, (error as Error).message); }
  }
  let baselineIntact = true;
  try {
    const fp: unknown = JSON.parse(read(path.join(batonDir, 'fingerprint.json')));
    if (!fp || typeof fp !== 'object' || Array.isArray(fp) || !('artifacts' in fp)) throw new Error('invalid fingerprint schema');
    const metadata = fp as Record<string, unknown>;
    if (typeof metadata.codebaton !== 'string' || metadata.profile !== config.profile ||
        typeof metadata.generatedAt !== 'string' || !Number.isFinite(Date.parse(metadata.generatedAt))) {
      throw new Error('invalid fingerprint metadata or profile mismatch');
    }
    const entries = (fp as { artifacts: unknown }).artifacts;
    if (!entries || typeof entries !== 'object' || Array.isArray(entries)) throw new Error('invalid fingerprint artifacts');
    const owned = entries as Record<string, unknown>;
    const allowed = new Map(artifacts.map((a) => [path.relative(root, a.path), a]));
    for (const key of Object.keys(owned)) {
      if (!allowed.has(key)) throw new Error(`unmanaged fingerprint path: ${key}`);
    }
    for (const [key, artifact] of allowed) {
      const entry = owned[key];
      const hash = entry && typeof entry === 'object' && 'sha256' in entry ? entry.sha256 : null;
      if (typeof hash !== 'string' || !/^[a-f0-9]{64}$/.test(hash)) {
        baselineIntact = false;
        add('warn', `baseline ${key}`, 'missing or invalid ownership hash');
        continue;
      }
      try {
        const text = read(artifact.path);
        const content = artifact.kind === 'section' ? sectionOf(text)?.section : text;
        if (content === undefined || sha256(content) !== hash) {
          baselineIntact = false;
          add('warn', `baseline ${key}`, 'edited or missing; does not match installation baseline');
        } else add('ok', `baseline ${key}`);
      } catch (error) {
        baselineIntact = false;
        add('warn', `baseline ${key}`, `edited, missing or unsafe: ${(error as Error).message}`);
      }
    }
  } catch (error) {
    baselineIntact = false;
    add('fail', 'baseline', (error as Error).message);
  }
  if (fixed && !baselineIntact) add('fail', 'fixed baseline', 'current files do not match a complete installation baseline');
  add('unverified', 'sandbox', 'role sandbox_mode was not enforced in Codex 0.153.4; read-only instructions are not a security boundary');
  add('unverified', 'model availability', 'syntax checks do not establish model access or server-side routing');
  return { checks, declarations, baselineIntact };
}
