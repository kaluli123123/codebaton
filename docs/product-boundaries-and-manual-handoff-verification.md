# Product boundaries and manual handoff: local verification

> Historical local verification checkpoint. Publication-status statements below describe the time of this verification, not the current branch or release status. Later commits and CI runs must be checked separately.

## Delivered scope

This documentation/template increment clarifies the existing product, rather than adding a cross-CLI runtime. The README and seven translations now describe native role configuration and evidence checks, explicitly deny automatic session transfer/switching/recovery, separate single-platform onboarding, and split optional diagnostic commands into platform-specific copyable blocks. Package metadata uses the same direct description.

New `docs/manual-handoff.md` and `templates/manual-handoff.md` provide an optional human procedure and blank record. They include goals/constraints, code baseline and dirty/untracked changes, decisions/failed attempts, actual versus unexecuted checks, allowed writes/next steps, uncertain external side effects, sender release and receiver acceptance. The record is not read, validated, executed or enforced by CodeBaton. Single-writer coordination is an operating rule, not a lock or automatic worktree isolation.

New `docs/evidence-and-compatibility.md` distinguishes the historical public baseline, dated local engineering records, native format/runtime observations and unverified capabilities. Node CI is not native CLI compatibility evidence. Automatic cross-CLI scheduling is explicitly not a committed roadmap item. Prior 91/117/150 reports remain historical snapshots; the matrix does not claim to have inspected current remote HEAD.

## Validation performed

- Targeted documentation suite: **4 passed, 0 failed** (three new contract groups plus existing README parity/link checks).
- Final stable-tree full isolated suite: **153 passed, 0 failed, 0 skipped** on Node.js 24.19.0.
- Final build and archive check passed: **57 files**, installed outside the source checkout using the existing offline npm cache; both adapters and eight-locale Claude JSON checks passed.
- The package requires both new public guides and the manual template. Only the exact public evidence-index filename is excepted from the existing raw-evidence exclusion; private/development reports, fixtures and JSONL remain excluded.
- All eight README command-block sequences match. No copyable block combines platform-specific Codex and Claude operations. Local documentation/template links resolve.
- Template tests protect required sections and unconfirmed sender/receiver checklists; code examples do not invent handoff/resume commands. The four tabletop cases are manual documentation walkthroughs, not measured recovery tests.
- Independent red review approved positioning, instructions, evidence boundaries, structural tests and package scope. Translation groups independently cross-reviewed each other's new content.
- Runtime source and all preexisting generated native Skill/role templates are byte-identical to the preceding locally validated implementation. Source hashes were unchanged during final full-suite/package checks.
- Historical linked report paths were checked against the recorded local initial commit. That is not a fresh remote repository verification.
- Best-effort source scan found no credential-shaped data or personal workstation paths. This is not universal secret detection.

## What was not established

This increment does not demonstrate reduced context loss, reliable cross-CLI continuation, conflict-free concurrent editing, automatic mutual exclusion, exactly-once side effects, automatic rollback/recovery, production reliability or measured cost savings. The checklist relies on human coordination and rechecking actual sources/evidence. Native runtime/account installation remains separate; the product is not a bundled one-click executor.

No actual model task, new dependency, Git write, remote CI run, GitHub release or npm publication was performed. Changes remain local and uncommitted together with the earlier validated Claude and Codex optimization increments. The earlier public CI result does not validate these unpublished changes.
