# Codex and Claude Code Adapter Implementation Plan

**Goal:** Preserve Codex behavior and add a safe offline Claude Code role adapter.
**Spec:** [Roadmap](ROADMAP.md) with user priority override: executor adapters before third-party providers.
**Architecture:** Native renderers share role purposes and installation safety, not model assignments or runtime evidence formats. The existing Codex pipeline remains default.
**Tech stack:** TypeScript, Node.js, yaml, existing safety/ownership engine.

## Adjudicated scope
- `--platform codex|claude`; absent means Codex.
- Single `.baton/baton.yaml`: legacy top-level `mode/profile/roles` remains Codex-only; optional `platforms.claude` is independent. Reject a second competing `platforms.codex` source.
- Claude `native` starter is Auto: five child models inherit and effort is omitted. No guessed model IDs and no cross-platform effort conversion. Explicit role model/effort overrides are supported; Fixed declarations reject aliases/inherit and need complete pins, but runtime Fixed validation is not implemented.
- Claude artifacts: `.claude/agents/*.md`, `.claude/skills/baton-orchestrator/SKILL.md`, project `CLAUDE.md` marked section. No root agent or settings mutation.
- Separate `.baton/fingerprints/claude.json`, tagged schema/platform. Existing Codex fingerprint stays byte-identical on Claude operations.
- Global default Claude directories supported. Nonempty `CLAUDE_CONFIG_DIR` rejected explicitly until verified; CODEX_HOME never redirects Claude.
- Claude `doctor` is offline. `--fixed`, `--online`, session-log flags, and Claude `usage` fail early rather than using Codex evidence.
- No Claude agent/model requests in implementation. Native `claude plugin validate` on disposable generated files tests configuration only.

## Ownership
- Blue: YAML document helpers, Claude role validation/rendering/templates, config/render tests.
- Red: Claude offline doctor, conservative cleaner, tests and cross-platform isolation review.
- Root: platform layout/fingerprint wrapper, init/CLI integration, shared Codex consumer updates, integration tests/docs/native verification.

## Tasks
- [x] Independent blue/red evidence and plan review; root adjudication.
- [x] Implement document selection and additive config updates that preserve unselected semantics/comments; formatting may normalize.
- [x] Implement native renderer and platform-owned inventory/fingerprint.
- [x] Implement Claude init, doctor, clean and explicit unsupported-runtime flag handling.
- [x] Preserve all 55 Codex tests; add both install orders, independent cleanup, malicious paths/links, invalid config and native frontmatter tests.
- [x] Run full tests/build, validate actual generated agent directories with Claude Code 2.1.270 without model requests, and smoke-test dist CLI.
- [x] Red/blue cross-review, root final verification, update scope/evidence docs.

## Risks and validation boundaries
The main regression risks are cross-platform state corruption, Codex override leakage, unknown models advertised as verified, and root/permissions claims not actually enforced. Native file validation does not establish active runtime model selection, account access or effort enforcement. Real Claude role execution and logs/usage remain an explicit later acceptance step.
