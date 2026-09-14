# CodeBaton Phase 2 Implementation Plan

**Goal:** Complete conservative cleanup, local usage reports, and bounded configuration checks.
**Architecture:** Keep Codex as the runtime. Generate files, inspect local evidence, and report uncertainty rather than claiming enforcement.
**Tech Stack:** TypeScript, Node.js 24, smol-toml, yaml, node:test.
**Spec:** [Roadmap](ROADMAP.md)

## Constraints and decisions
- No Git writes, publishing, paid probes, or credential changes are needed for this implementation.
- Blue owns usage parsing/reporting and its tests. Red owns filesystem safety/cleanup and its tests. Root owns doctor, CLI integration, and documentation. Cross-review follows integration.
- Existing project creation pins the root model. Existing edited project config and global defaults must not be overwritten. This is narrower than the conflicting role-only wording in the original plan.
- Fixed checks compare current declarations and last observed thread evidence. Missing roles remain unverified. No historical fingerprint binding or server routing proof is claimed.
- Cleanup preserves all bytes outside the owned section, including separator whitespace not recorded as owned.
- Unknown counters/prices remain unknown. Subscription quota is account-wide.

## Work sequence
- [x] Reproduce baseline: 16 existing tests pass; 6 phase-2 failures; build passes.
- [x] Independent red/blue plan review and root adjudication.
- [x] Safety and cleanup: validate fingerprint schema and managed paths; reject unsafe links; revalidate preview before apply; never adopt preexisting identical files; preserve edited content. Test traversal, links, malformed sections, and changed preview targets.
- [x] Usage: bounded first-line metadata reads and streaming JSONL; own-thread filtering; response deduplication; per-model attribution; nullable counters; project filtering; date validation; prices and snapshots. Correct arithmetic regression to USD 0.091002.
- [x] Doctor: parse actual role/config TOML; independent field errors; check skill/section and fingerprint drift; compare observed threads and list unobserved roles; opt-in bounded codex doctor subprocess with explicit uncertainty.
- [x] Root integrates command-specific options/help; test malformed input and unsupported flags.
- [x] Compare sanitized fixtures with the reference script; run npm test and npm run build; smoke-test dist CLI in temporary projects.
- [x] Red/blue cross-review, fix blocking findings, rerun verification, and update project status.

## Interfaces
- rollout.ts: readMeta(file), collectSessions(dir,{since?}), analyzeThread(meta).
- cli/usage.ts: runUsage({cwd,since?,sessionsDir?,json,out}): Promise<number>.
- cli/clean.ts: runClean({cwd,global,yes,dryRun,version,out}): Promise<number>.
- cli/doctor.ts: runDoctor({cwd,global,fixed,online,sessionsDir?,out}): Promise<number>.

## Validation and evidence limits
Run repository-native `npm test` and `npm run build`. Real runtime log inspection is distinct from fixture checks. Model enumeration and sandbox permission probes are not silently performed. The online check only compares Codex-reported effective root model with current config; equal values do not prove project trust or loading.
