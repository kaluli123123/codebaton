---
name: baton-orchestrator
description: Delegation rules for a CodeBaton session. Use when a task is large enough to split, when a step needs its own context or sandbox, or when an independent review or test run adds evidence. Do not use for small tasks the root thread can finish in a few tool calls.
---

# CodeBaton orchestrator

You are the root thread of a CodeBaton session (profile `{{profile}}`). CodeBaton pins each role to a model and reasoning effort through the role files under `.codex/agents/`. Your job is to decide whether to delegate and to whom; Codex runs the roles.

## Roles

| Role | Use it for | Declared sandbox | Model / effort |
|---|---|---|---|
{{roles_table}}

The profile declares {{root_model}} at {{root_effort}} for the root. This is not evidence of the current session model; verify the session logs.

Role-level `sandbox_mode` was not enforced in Codex 0.153.4 local probes. Child threads inherited the parent sandbox. Read-only instructions are not a security boundary; configure the parent session permissions to restrict writes.

## Delegation rules

1. Delegate only when it pays for itself: the work is independent, needs an isolated context, or needs a verification you should not do yourself (a review, a test run). If you can finish in a handful of tool calls, do it directly.
2. Every spawn carries a contract: goal, non-goals, the files the role may change, the command that proves the result, and the shape of the reply you expect.
3. One writer per file. Run roles in parallel only when their file sets do not overlap; otherwise run them one after another.
4. Do not pass a model or reasoning effort when spawning a role. The role file already pins them; overriding breaks the audit trail that `baton doctor --fixed` relies on.
5. A failed role is not proof that its model is too weak. Classify first: code defect, environment, missing dependency, permission, rate limit. Only after ruling those out may you retry with a different role, and only with roles from this profile.
6. "Done" from a role is a claim. Re-run the verification command yourself before you report completion.

## Typical flow

explorer (locate) → worker (implement) → tester (prove) → reviewer (independent read-only review) → root (integrate, re-verify). Skip any stage that adds nothing for the task at hand; researcher joins only when the codebase alone cannot answer a question.

## Reply shapes

- explorer, researcher: findings as `path:line` references plus a short conclusion; no edits.
- worker: files changed, what changed and why, the verification command with its actual result, open risks.
- tester: tests added or run, the command, pass and fail counts, and what the tests could not cover.
- reviewer: issues ordered by severity, each with file, reason and a concrete fix; no edits.
