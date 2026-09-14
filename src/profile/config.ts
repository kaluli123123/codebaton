// .baton/baton.yaml: mode, profile name, and per-role overrides.
import { parse as parseYaml, stringify as stringifyYaml } from 'yaml';
import { assertEffort, assertModelId, assertSandbox, BatonError, ROLE_NAMES, type Profile, type RoleSpec } from './types.ts';

export const MODES = ['fixed', 'auto'] as const;
export type Mode = (typeof MODES)[number];

export interface RoleOverride {
  model?: string;
  model_reasoning_effort?: string;
  sandbox_mode?: string;
}

export interface BatonConfig {
  mode: Mode;
  profile: string;
  roles?: Record<string, RoleOverride>;
}

export function parseBatonConfig(text: string): BatonConfig {
  const raw: unknown = parseYaml(text);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new BatonError('baton.yaml: expected a mapping with mode and profile');
  }
  const obj = raw as Record<string, unknown>;
  if (!MODES.includes(obj.mode as Mode)) {
    throw new BatonError(`baton.yaml: mode must be one of ${MODES.join(', ')}, got ${JSON.stringify(obj.mode)}`);
  }
  if (typeof obj.profile !== 'string' || obj.profile === '') {
    throw new BatonError('baton.yaml: profile must be a non-empty string');
  }
  const config: BatonConfig = { mode: obj.mode as Mode, profile: obj.profile };
  if (obj.roles !== undefined) {
    if (!obj.roles || typeof obj.roles !== 'object' || Array.isArray(obj.roles)) {
      throw new BatonError('baton.yaml: roles must be a mapping of role name to overrides');
    }
    config.roles = obj.roles as Record<string, RoleOverride>;
  }
  return config;
}

export function renderBatonConfig(config: BatonConfig): string {
  const header = [
    '# CodeBaton project settings. Written once by `baton init`; never overwritten.',
    '# roles: per-role overrides, only the fields that differ from the profile, e.g.',
    '#   roles:',
    '#     reviewer:',
    '#       model_reasoning_effort: medium',
    '',
  ].join('\n');
  return header + stringifyYaml({ mode: config.mode, profile: config.profile, ...(config.roles ? { roles: config.roles } : {}) });
}

/** Returns a new profile with baton.yaml overrides applied; the built-in profile is left untouched. */
export function applyOverrides(profile: Profile, config: BatonConfig): Profile {
  if (!config.roles) return profile;
  const known: string[] = ['root', ...ROLE_NAMES];
  for (const name of Object.keys(config.roles)) {
    if (!known.includes(name)) {
      throw new BatonError(`baton.yaml: unknown role "${name}". Roles: ${known.join(', ')}`);
    }
  }
  const rootOverride = config.roles.root;
  const root = rootOverride
    ? {
        model: rootOverride.model === undefined ? profile.root.model : assertModelId(rootOverride.model, 'baton.yaml roles.root'),
        effort:
          rootOverride.model_reasoning_effort === undefined
            ? profile.root.effort
            : assertEffort(rootOverride.model_reasoning_effort, 'baton.yaml roles.root'),
      }
    : profile.root;
  if (rootOverride?.sandbox_mode !== undefined) {
    throw new BatonError('baton.yaml roles.root: sandbox_mode is a session setting; set it in config.toml instead');
  }
  const roles: RoleSpec[] = profile.roles.map((role) => {
    const o = config.roles?.[role.name];
    if (!o) return role;
    const where = `baton.yaml roles.${role.name}`;
    return {
      ...role,
      model: o.model === undefined ? role.model : assertModelId(o.model, where),
      effort: o.model_reasoning_effort === undefined ? role.effort : assertEffort(o.model_reasoning_effort, where),
      sandbox: o.sandbox_mode === undefined ? role.sandbox : assertSandbox(o.sandbox_mode, where),
    };
  });
  return { ...profile, root, roles };
}
