// Role matrix model: a role says what a step may do; model + effort say who does it and how deep.

export const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max', 'ultra'] as const;
export type Effort = (typeof EFFORTS)[number];

export const SANDBOXES = ['read-only', 'workspace-write'] as const;
export type Sandbox = (typeof SANDBOXES)[number];

export const ROLE_NAMES = ['explorer', 'researcher', 'worker', 'tester', 'reviewer'] as const;
export type RoleName = (typeof ROLE_NAMES)[number];

export interface RoleSpec {
  name: RoleName;
  /** One line; Codex shows it to the root thread when it picks a role. */
  description: string;
  model: string;
  effort: Effort;
  sandbox: Sandbox;
}

export interface Profile {
  name: string;
  /** The session thread itself; written to config.toml, not to a role file. */
  root: { model: string; effort: Effort };
  /** `[agents]` defaults; only reached by spawns that name no role. */
  subagents: { maxConcurrentThreads: number; defaultModel: string; defaultEffort: Effort };
  roles: readonly RoleSpec[];
}

export class BatonError extends Error {}

const MODEL_ID = /^[A-Za-z0-9][A-Za-z0-9._:/-]*$/;

export function assertModelId(value: unknown, where: string): string {
  if (typeof value !== 'string' || !MODEL_ID.test(value)) {
    throw new BatonError(`${where}: model must be a plain model id, got ${JSON.stringify(value)}`);
  }
  return value;
}

export function assertEffort(value: unknown, where: string): Effort {
  if (!EFFORTS.includes(value as Effort)) {
    throw new BatonError(`${where}: reasoning effort must be one of ${EFFORTS.join(', ')}, got ${JSON.stringify(value)}`);
  }
  return value as Effort;
}

export function assertSandbox(value: unknown, where: string): Sandbox {
  if (!SANDBOXES.includes(value as Sandbox)) {
    throw new BatonError(`${where}: sandbox must be one of ${SANDBOXES.join(', ')}, got ${JSON.stringify(value)}`);
  }
  return value as Sandbox;
}
