import { isMap, parseDocument, stringify } from 'yaml';
import { BatonError, ROLE_NAMES, assertEffort, assertModelId, assertSandbox } from './types.ts';
import { parseBatonConfig, renderBatonConfig, type BatonConfig } from './config.ts';
import { parseClaudeConfig, type ClaudeConfig } from './claude.ts';

/** Parse the shared envelope; platform getters validate only their selected scope. */
export function parseBatonDocument(text: string) {
  const doc = parseDocument(text, { uniqueKeys: true });
  if (doc.errors.length) throw new BatonError(`baton.yaml: ${doc.errors[0]!.message}`);
  if (!isMap(doc.contents)) throw new BatonError('baton.yaml: expected a mapping');
  for (const pair of doc.contents.items) {
    if (!['mode', 'profile', 'roles', 'platforms'].includes(String(pair.key))) {
      throw new BatonError(`baton.yaml: unknown top-level field "${String(pair.key)}"`);
    }
  }
  if (doc.has('mode') !== doc.has('profile') || (doc.has('roles') && !doc.has('mode'))) {
    throw new BatonError('baton.yaml: legacy Codex mode and profile must be present together');
  }
  const platforms = doc.get('platforms', true);
  if (platforms !== undefined) {
    if (!isMap(platforms)) throw new BatonError('baton.yaml: platforms must be a mapping');
    for (const pair of platforms.items) {
      if (String(pair.key) !== 'claude') throw new BatonError(`baton.yaml: unknown platform "${String(pair.key)}"`);
      if (!isMap(pair.value)) throw new BatonError('baton.yaml: platforms.claude must be a mapping');
    }
  }
  return doc;
}
export function getCodexConfig(text: string): BatonConfig | null {
  const doc = parseBatonDocument(text);
  if (!['mode', 'profile', 'roles'].some((key) => doc.has(key))) return null;
  const raw = doc.toJS() as Record<string, unknown>;
  const value = Object.fromEntries(['mode', 'profile', 'roles'].filter((key) => doc.has(key)).map((key) => [key, raw[key]]));
  const config = parseBatonConfig(stringify(value));
  if (config.roles) for (const [name, role] of Object.entries(config.roles)) {
    if (!(['root', ...ROLE_NAMES] as string[]).includes(name)) throw new BatonError(`baton.yaml: unknown Codex role "${name}"`);
    if (!role || typeof role !== 'object' || Array.isArray(role)) throw new BatonError(`baton.yaml: role ${name} must be a mapping`);
    for (const key of Object.keys(role)) {
      if (!['model', 'model_reasoning_effort', 'sandbox_mode'].includes(key)) throw new BatonError(`baton.yaml: unknown Codex role field "${key}"`);
    }
    if (role.model !== undefined) assertModelId(role.model, `baton.yaml roles.${name}`);
    if (role.model_reasoning_effort !== undefined) assertEffort(role.model_reasoning_effort, `baton.yaml roles.${name}`);
    if (role.sandbox_mode !== undefined) {
      if (name === 'root') throw new BatonError('baton.yaml roles.root: sandbox_mode is a session setting');
      assertSandbox(role.sandbox_mode, `baton.yaml roles.${name}`);
    }
  }
  return config;
}
export function getClaudeConfig(text: string): ClaudeConfig | null {
  const doc = parseBatonDocument(text);
  if (!doc.hasIn(['platforms', 'claude'])) return null;
  return parseClaudeConfig((doc.toJS() as { platforms: { claude: unknown } }).platforms.claude);
}
export function addCodexConfig(text: string | null, config: BatonConfig): string {
  const checked = getCodexConfig(renderBatonConfig(config))!;
  if (text === null) return renderBatonConfig(checked);
  const doc = parseBatonDocument(text);
  if (getCodexConfig(text) !== null) return text;
  for (const [key, value] of Object.entries(checked)) doc.set(key, value);
  return doc.toString();
}
export function addClaudeConfig(text: string | null, config: ClaudeConfig): string {
  const checked = parseClaudeConfig(config);
  const doc = parseBatonDocument(text ?? '{}\n');
  if (text !== null && getClaudeConfig(text) !== null) return text;
  doc.setIn(['platforms', 'claude'], checked);
  return doc.toString();
}
