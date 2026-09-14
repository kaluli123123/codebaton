import { BatonError, ROLE_NAMES, assertModelId, type RoleName } from './types.ts';
import { PRO } from './pro.ts';

export const CLAUDE_EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'] as const;
export type ClaudeEffort = (typeof CLAUDE_EFFORTS)[number];
export interface ClaudeOverride { model?: string; effort?: ClaudeEffort }
export interface ClaudeConfig {
  mode: 'auto' | 'fixed';
  profile: 'native';
  roles?: Partial<Record<RoleName, ClaudeOverride>>;
}
export interface ClaudeRole {
  name: RoleName;
  description: string;
  model: string;
  effort?: ClaudeEffort;
  tools?: readonly string[];
}
export function assertClaudeEffort(value: unknown, where = 'Claude role'): ClaudeEffort {
  if (!CLAUDE_EFFORTS.includes(value as ClaudeEffort)) {
    throw new BatonError(`${where}: effort must be one of ${CLAUDE_EFFORTS.join(', ')}`);
  }
  return value as ClaudeEffort;
}
function mapping(value: unknown, where: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new BatonError(`${where}: expected a mapping`);
  return value as Record<string, unknown>;
}
function knownKeys(obj: Record<string, unknown>, allowed: readonly string[], where: string): void {
  for (const key of Object.keys(obj)) if (!allowed.includes(key)) throw new BatonError(`${where}: unknown field "${key}"`);
}
// Full IDs are declarations, not proof of model access or server routing.
export function isClaudeModelPin(model: string): boolean {
  return model.startsWith('claude-') && /[0-9]/.test(model) && !model.endsWith('-latest');
}
export function parseClaudeConfig(value: unknown): ClaudeConfig {
  const raw = mapping(value, 'platforms.claude');
  knownKeys(raw, ['mode', 'profile', 'roles'], 'platforms.claude');
  if (raw.mode !== 'auto' && raw.mode !== 'fixed') throw new BatonError('platforms.claude: mode must be auto or fixed');
  if (raw.profile !== 'native') throw new BatonError('platforms.claude: profile must be native');
  const out: ClaudeConfig = { mode: raw.mode, profile: 'native' };
  if (raw.roles !== undefined) {
    const roles = mapping(raw.roles, 'platforms.claude.roles');
    out.roles = {};
    for (const [name, value] of Object.entries(roles)) {
      if (!(ROLE_NAMES as readonly string[]).includes(name)) throw new BatonError(`platforms.claude: unknown role "${name}"; root uses the session settings`);
      const entry = mapping(value, `platforms.claude.roles.${name}`);
      knownKeys(entry, ['model', 'effort'], `platforms.claude.roles.${name}`);
      const role: ClaudeOverride = {};
      if (entry.model !== undefined) role.model = assertModelId(entry.model, `platforms.claude.roles.${name}`);
      if (entry.effort !== undefined) role.effort = assertClaudeEffort(entry.effort, `platforms.claude.roles.${name}`);
      out.roles[name as RoleName] = role;
    }
  }
  if (out.mode === 'fixed') {
    for (const name of ROLE_NAMES) {
      const role = out.roles?.[name];
      if (!role?.model || !isClaudeModelPin(role.model) || role.effort === undefined) {
        throw new BatonError(`platforms.claude fixed: ${name} requires an explicit full Claude model ID and effort; inherit, aliases and latest IDs are not pins`);
      }
    }
  }
  return out;
}
export function resolveClaudeRoles(config: ClaudeConfig): ClaudeRole[] {
  const checked = parseClaudeConfig(config);
  return PRO.roles.map(({ name, description, sandbox }) => ({
    name, description, model: checked.roles?.[name]?.model ?? 'inherit',
    ...(checked.roles?.[name]?.effort === undefined ? {} : { effort: checked.roles[name]!.effort }),
    ...(sandbox === 'read-only' ? { tools: name === 'researcher' ? ['Read', 'Grep', 'Glob', 'WebSearch', 'WebFetch'] : ['Read', 'Grep', 'Glob'] } : {}),
  }));
}
