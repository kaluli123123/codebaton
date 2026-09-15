# Product boundaries and manual handoff implementation plan

**Goal:** Address product-feedback expectations through clearer positioning, independent single-platform onboarding, reviewable manual handoff guidance and dated evidence boundaries.

This records the root plan published before implementation after independent red/blue review. It is a documentation/template/contract-test increment, not a cross-CLI runtime subsystem.

## Approved scope

- [x] Update the English README and seven translations: native role configuration/evidence checks, no automatic session transfer/switching/recovery, separate Codex and optional Claude onboarding, optional diagnostics split by platform.
- [x] Add `docs/manual-handoff.md` and `templates/manual-handoff.md`: goals/constraints, baseline plus dirty/untracked state, decisions/failed attempts, verification evidence, allowed writes/next steps, uncertain side effects, sender release and receiver acceptance.
- [x] State that the checklist is human-filled and not loaded, validated or enforced by CodeBaton. Require review of current sources/evidence rather than trusting summaries or previous completion claims. Document single-writer coordination and manual restart checks without lock/rollback guarantees.
- [x] Add `docs/evidence-and-compatibility.md`, update ROADMAP/SECURITY, and separate the historical public baseline from dated local records and unverified capability. Node CI is not native CLI compatibility evidence. Automatic cross-CLI scheduling is not a committed roadmap item.
- [x] Add structural documentation regressions for template fields/unchecked acceptance, separate-platform executable blocks and local links/package entries. These do not validate human compliance, context retention or recovery effectiveness.
- [x] Package the two new public guides and the standalone manual template without installing it into generated native roles or Skills. Permit only the exact public evidence-index path through the existing raw-evidence packaging exclusion.
- [x] Run targeted and full isolated test suites, build/cached package smoke, source-change checks and independent red/blue review. Record actual results separately.

## Risks and boundaries

A structured record is still selective; it cannot promise lossless context. A checked box is a human claim, not authenticated ownership or mutual exclusion. Unknown baseline changes, active writers and uncertain external side effects require human reconciliation. No artifact should automatically execute its embedded commands or include credentials/raw private transcripts.

Historical reports remain snapshots; neither an old CI badge nor local test counts prove current publication, native runtime behavior, production reliability or measured task benefit. Source installation and separate native runtime/account setup remain requirements; this increment does not make the product a bundled one-click runtime.

## Out of scope

No changes to runtime source, generated native Skill/role behavior, automatic scheduling, workspace locks, model probes, new dependencies, Git writes, remote CI runs, GitHub releases or npm publication. Preserve all earlier uncommitted Claude and Codex optimization work.
