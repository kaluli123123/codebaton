import { PRO } from './pro.ts';
import { BatonError, type Profile } from './types.ts';

const BUILT_IN: Record<string, Profile> = { pro: PRO };

export function builtInProfileNames(): string[] {
  return Object.keys(BUILT_IN);
}

export function builtInProfile(name: string): Profile {
  const profile = BUILT_IN[name];
  if (!profile) {
    throw new BatonError(`Unknown profile "${name}". Built-in profiles: ${builtInProfileNames().join(', ')}`);
  }
  return profile;
}
