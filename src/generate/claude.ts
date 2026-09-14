import { readFileSync } from 'node:fs';
import path from 'node:path';
import { stringify } from 'yaml';
import { resolveClaudeRoles, type ClaudeConfig } from '../profile/claude.ts';
import { SECTION_BEGIN, SECTION_END, SKILL_NAME, type Artifact } from './render.ts';

export interface ClaudeLayout { claudeDir: string; projectDir: string | null }
const TEMPLATES = path.join(import.meta.dirname, '..', '..', 'templates');
function read(name: string): string { return readFileSync(path.join(TEMPLATES, name), 'utf8'); }
export function renderClaudeArtifacts(config: ClaudeConfig, layout: ClaudeLayout): Artifact[] {
  const roles = resolveClaudeRoles(config);
  const out: Artifact[] = roles.map((role) => {
    const header = stringify({ name: role.name, description: role.description, model: role.model,
      ...(role.effort === undefined ? {} : { effort: role.effort }),
      ...(role.tools === undefined ? {} : { tools: [...role.tools] }),
    });
    return { path: path.join(layout.claudeDir, 'agents', `${role.name}.md`),
      content: `---\n${header}---\n\n${read(`roles/${role.name}.md`).trimEnd()}\n`, kind: 'file' };
  });
  const rows = ['| Role | Model | Effort |', '| --- | --- | --- |',
    ...roles.map((role) => `| ${role.name} | ${role.model} | ${role.effort ?? 'inherit'} |`)].join('\n');
  out.push({ path: path.join(layout.claudeDir, 'skills', SKILL_NAME, 'SKILL.md'),
    content: read('claude/SKILL.md').replace('{{roles_table}}', rows), kind: 'file' });
  if (layout.projectDir) out.push({ path: path.join(layout.projectDir, 'CLAUDE.md'),
    content: `${SECTION_BEGIN}\n${read('claude/section.md').trimEnd()}\n${SECTION_END}\n`, kind: 'section' });
  return out;
}
