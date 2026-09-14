// Turns a profile into the set of files Codex reads.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { Profile } from '../profile/types.ts';
import { renderConfigToml, renderRoleToml } from './toml.ts';

export const SECTION_BEGIN = '<!-- baton:begin -->';
export const SECTION_END = '<!-- baton:end -->';
export const SKILL_NAME = 'baton-orchestrator';

export interface Artifact {
  /** Absolute path on disk. */
  path: string;
  content: string;
  /** `file`: owns the whole file. `section`: owns one marked block inside a shared file (AGENTS.md). */
  kind: 'file' | 'section';
}

export interface Layout {
  /** Where `.codex/agents/*.toml` go; the Codex config directory. */
  codexDir: string;
  /** Where `skills/<name>/SKILL.md` goes. */
  agentsDir: string;
  /** Project root for AGENTS.md and config.toml; null for a global install. */
  projectDir: string | null;
}

const TEMPLATES = path.join(import.meta.dirname, '..', '..', 'templates');

function template(name: string): string {
  return readFileSync(path.join(TEMPLATES, name), 'utf8');
}

function fill(text: string, values: Record<string, string>): string {
  return text.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    const v = values[key];
    if (v === undefined) throw new Error(`template placeholder without value: ${key}`);
    return v;
  });
}

export function renderSkill(profile: Profile): string {
  const rows = profile.roles
    .map((r) => `| ${r.name} | ${r.description} | ${r.sandbox} | ${r.model} / ${r.effort} |`)
    .join('\n');
  return fill(template('skill/SKILL.md'), {
    roles_table: rows,
    root_model: profile.root.model,
    root_effort: profile.root.effort,
    profile: profile.name,
  });
}

export function renderAgentsSection(profile: Profile): string {
  const body = fill(template('agents-section.md'), {
    roles: profile.roles.map((r) => r.name).join(', '),
    profile: profile.name,
  }).trimEnd();
  return `${SECTION_BEGIN}\n${body}\n${SECTION_END}\n`;
}

export function renderArtifacts(profile: Profile, layout: Layout): Artifact[] {
  const out: Artifact[] = [];
  if (layout.projectDir) {
    out.push({ path: path.join(layout.codexDir, 'config.toml'), content: renderConfigToml(profile), kind: 'file' });
  }
  for (const role of profile.roles) {
    out.push({
      path: path.join(layout.codexDir, 'agents', `${role.name}.toml`),
      content: renderRoleToml(role, template(`roles/${role.name}.md`), profile.name),
      kind: 'file',
    });
  }
  out.push({ path: path.join(layout.agentsDir, 'skills', SKILL_NAME, 'SKILL.md'), content: renderSkill(profile), kind: 'file' });
  if (layout.projectDir) {
    out.push({ path: path.join(layout.projectDir, 'AGENTS.md'), content: renderAgentsSection(profile), kind: 'section' });
  }
  return out;
}
