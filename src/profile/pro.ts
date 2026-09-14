import type { Profile } from './types.ts';

// Model IDs and efforts were observed in local Codex 0.153.4 rollout logs
// on 2026-09-14 (see the project verification notes), not guaranteed for every account.
export const PRO: Profile = {
  name: 'pro',
  root: { model: 'gpt-6-astra', effort: 'medium' },
  subagents: { maxConcurrentThreads: 4, defaultModel: 'gpt-5.6-luna', defaultEffort: 'max' },
  roles: [
    {
      name: 'explorer',
      description:
        'Read-only code scout. Use to locate files, symbols, call paths and configuration before implementing.',
      model: 'gpt-5.6-luna',
      effort: 'max',
      sandbox: 'read-only',
    },
    {
      name: 'researcher',
      description:
        'Read-only investigator for docs, dependency source and external references. Use when the codebase alone cannot answer a question.',
      model: 'gpt-5.6-luna',
      effort: 'max',
      sandbox: 'read-only',
    },
    {
      name: 'worker',
      description: 'Bounded implementer. Use once the target files and the verification command are known.',
      model: 'gpt-5.6-luna',
      effort: 'max',
      sandbox: 'workspace-write',
    },
    {
      name: 'tester',
      description: 'Writes and runs tests. Use to prove a change works or to reproduce a bug before it is fixed.',
      model: 'gpt-5.6-luna',
      effort: 'max',
      sandbox: 'workspace-write',
    },
    {
      name: 'reviewer',
      description:
        'Independent read-only reviewer. Use after implementation to get an ordered list of issues; it never edits.',
      model: 'gpt-6-astra',
      effort: 'low',
      sandbox: 'read-only',
    },
  ],
};
