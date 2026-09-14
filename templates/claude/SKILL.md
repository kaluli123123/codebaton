---
name: baton-orchestrator
description: Delegate independent implementation, research, testing and review to CodeBaton roles. Use only when separate context or independent evidence helps, not for small tasks.
---

# CodeBaton for Claude Code

Claude Code runs the roles declared in `.claude/agents/`. Use its native Agent tool; CodeBaton does not run a scheduler.
The root model, effort and permissions remain session settings. The native Auto starter inherits the root model and effort; inheritance is not multi-model routing proof.

## Role declarations

{{roles_table}}

## Delegation rules

1. Delegate only independent work, isolated context or useful verification. Finish small tasks directly.
2. Include goal, non-goals, allowed files, verification command and expected reply with every delegation.
3. Keep one writer per file. Parallel work must have disjoint file ownership.
4. Use the named role. Do not override its model or effort in the Agent invocation.
5. Classify failures before retrying: code, dependency, environment, permission, rate limit or model access. Do not silently switch models.
6. Re-run verification before accepting a role's completion claim.

Typical flow: explorer locates, worker implements, tester verifies, reviewer checks independently, root integrates and verifies. Researcher joins only when external evidence helps.
Read-only roles have restricted tool declarations, not a separate OS sandbox. Parent permissions and native policy still apply.
Model aliases, organization policy and environment overrides can change the effective model. Declared effort support depends on the model. Runtime model, effort and usage remain unverified by this adapter.

Return findings with path and line evidence; implementers report changed files, verification and remaining risks. Reviewers return ordered issues or no findings.
