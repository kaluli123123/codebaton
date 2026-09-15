# Claude observed transcript counters implementation plan

**Goal:** Report partial observed Claude transcript counters from an explicitly selected directory, without implying complete consumption or runtime verification.

**Architecture:** Keep the Claude parser/report and CLI presenter separate from Codex accounting. Use explicit metadata filters, cross-file identity conflict checks, bounded streaming and permanently partial coverage. No snapshots or native processes.

**Tech stack:** Existing TypeScript, Node.js >=22.18, node:test; no new dependency.

**Design authority:** Root decision after independent red/blue feasibility and cross-review. This document records the agreed contract; it does not claim implementation tests have passed.

## Evidence and limits

A bounded structural inspection of two existing workspace-related transcript prefixes found repeated request/message pairs with identical four usage counters and distinct row UUIDs. This demonstrates that counting each row can overcount those observations. No CodeBaton-specific Claude transcript was found; no model task was executed. Fields named `isSidechain` were present and no true values were reported, but the full false/missing/type distribution was not established. Requiring explicit boolean false is therefore a conservative acceptance rule, not native behavior proof. Changed-request semantics, child linkage, billing arithmetic and complete historical coverage remain unverified. Synthetic tests reproduce selected shapes, not private transcripts.

## Global constraints

- No credential/settings reads by the Claude feature, model calls, dependency changes, Git writes or publication. Final archive installation uses the existing npm cache with `--offline`; a cache miss blocks that smoke test rather than fetching dependencies.
- Require `--sessions-dir`; reject Claude `--since` and nonempty `CLAUDE_CONFIG_DIR` before reads (exit 2).
- Keep Claude doctor runtime/session flags rejected. Do not change Codex accounting, prices, JSON or snapshot behavior.
- Read immediate regular JSONL children only, no child-directory recursion or default home search.
- Reject unsafe links and nonregular input. Bound enumeration before sorting; fail closed on directory-entry overflow rather than silently select an unstable subset.
- Bound cumulative bytes, line size, identity/model counts and warning output. Validate UTF-8, close descriptors, and never parse a skipped long-line suffix as a new record.
- No raw paths, session/request/message identifiers, arbitrary model text, content or OS-error excerpts in output.
- Coverage is always partial. Parse integrity is a separate statement, never a project completeness guarantee.

## Interface

`inspectClaudeTranscripts({ cwd, sessionsDir, limits? }): Promise<ClaudeTranscriptReport>` in `src/usage/claude.ts`.

Report fields: `platform: claude`, `schemaVersion: 1`, `scope: selected_transcript_observations`, `coverage: partial`, `integrity: ok | incomplete`, `counters`, `byModel`, `warnings`.

Counters retain four separate native field names: `input_tokens`, `output_tokens`, `cache_creation_input_tokens`, `cache_read_input_tokens`. Values are nonnegative safe integers or null. No derived total, cost, role, effort, quota or response count. `byModel` is an array of model/null and counters; warnings contain bounded reason codes and counts. Unrecognized/custom model labels are redacted, not echoed. Recognized labels are observations, not resolved server identity.

Across all selected files, establish session/request/message identity and detect conflicts before filtering/aggregation. Changed request for the same session/message is conservative conflict. Conflicting project/sidechain claims cannot be hidden by dropping an ineligible copy. Conflicting model invalidates both attribution buckets and overall aggregates. Missing/invalid counters and overflow remain unknown; no accepted evidence produces null counters, never verified zero consumption. Compare absolute recorded cwd lexically to trusted canonical cwd without resolving arbitrary logged paths. Explicit false sidechain is a filter, not proof of root ownership.

## Work and ownership

- [x] Parser builder: create `src/usage/claude.ts` and `test/claude-usage-parser.test.ts`. First encode the contract using synthetic metadata records; implement streaming/conflict logic; run dedicated tests.
- [x] Integration builder: create `src/cli/claude-usage.ts`, change `src/cli/main.ts` and eight catalogs, add `test/claude-usage-cli.test.ts`, adjust only the obsolete missing-input assertion in `test/claude-check-clean.test.ts`. Test pre-read rejections, privacy, eight-language JSON invariance and unchanged Codex snapshots.
- [x] Documentation builder: update all eight READMEs, dual-platform guide, roadmap and SECURITY. Preserve identical fenced commands across translations; describe partial support and all exclusions. Historical reports remain snapshots.
- [x] Independent red reviewer: review both implementations and add only `test/claude-usage-red.test.ts` for adversarial cases. Root arbitrates findings and assigns fixes.
- [x] Root: run full `npm test`, `npm run build`, standalone packed CLI verification and an explicit-input synthetic Claude smoke outside checkout. Inspect diff/privacy and record actual results separately.

## Acceptance cases

Duplicate rows and files count once; changed usage/model/request or conflicting eligibility produces unknown/incomplete results. Missing/negative/fractional/unsafe counters, malformed/truncated JSON, invalid UTF-8 and oversized input never masquerade as complete data. Nonboolean sidechain values and foreign cwd cannot establish eligibility. Empty input is unknown. Symlink roots/ancestors/leaves, FIFOs and directory-entry/byte/identity/model budgets are exercised. Arbitrary body/identifier/model secret sentinels stay absent from text, JSON and errors. JSON does not vary with locale; the existing Codex regression suite and snapshot contract remain intact.

## Delivery boundary

This iteration is local implementation and verification only. It does not authorize another commit, push, GitHub release, npm publication or paid/native model validation.
