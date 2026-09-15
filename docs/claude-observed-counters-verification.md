# Claude observed transcript counters: local verification

> Historical local verification checkpoint. Publication-status statements below describe the time of this verification, not the current branch or release status. Later commits and CI runs must be checked separately.

## Delivered scope

`baton usage --platform claude --sessions-dir /path/to/project-logs [--json]` now has an independent read-only adapter. This report concerns local, uncommitted changes after the initial public commit; it does not claim these changes are already on GitHub or npm.

The adapter reads bounded top-level regular JSONL files from an explicitly selected directory. Coverage is always partial, independent of parse integrity. Four raw counters remain separate and nullable. Unknown model labels are redacted; no raw identifiers, paths or content are returned. No snapshots, prices, derived totals, child aggregation, effort/role inference, home discovery, configuration reads or native model calls are part of this feature. Claude `--since` and nonempty `CLAUDE_CONFIG_DIR` are rejected before reads; doctor runtime flags stay rejected.

## Evidence limits

Bounded structural inspection of two existing workspace-related transcript prefixes established repeated request/message pairs with identical usage counters under different row UUIDs. No CodeBaton-specific Claude run was available. The full boolean distribution of `isSidechain` was not established; requiring explicit false is a conservative filter, not proof of root identity. Synthetic test fixtures preserve selected field shapes, not original records. No complete native accounting, billing arithmetic or server-side model identity is verified.

## Verification results

- Full native suite: **117 passed, 0 failed** on Node.js 24.19.0.
- Independent parser/adversarial suite: **22 passed, 0 failed**.
- Claude CLI tests with ambient `CLAUDE_CONFIG_DIR` set: **4 passed, 0 failed**, proving test environment isolation and expected rejection handling.
- Package verifier: build passed; **54-file** archive installed outside the checkout using `npm install --offline`; both offline adapters and eight-locale Claude JSON checks passed. A cache miss would fail rather than fetch dependencies. An earlier exploratory run used the existing network-capable installation command; the final frozen-tree run used offline cache only.
- `npm pack --dry-run --offline`: passed, including prepack compilation.
- Source file hashes were unchanged during the final full-suite and package verification.
- Codex rollout parsing, reporting, CLI usage and shared filesystem safety source files are unchanged. Existing Codex regression/snapshot tests still pass.
- README code-block/link tests, locale key/placeholder checks and JSON invariance passed in the full suite.
- Diff whitespace checks passed. Best-effort scan found no credential-shaped content or personal workstation paths in the reviewed source tree; this is not a guarantee for every secret format.

## Review findings resolved

Independent review required explicit contradictory nested message role/type fields to be excluded and included in the identity conflict signature. Valid plus contradictory copies in either order now produce unknown aggregates instead of retaining apparently valid counts. Deliberately omitted fields remain supported, without asserting native schema completeness.

Other reviewed cases include cross-file duplicates, changed requests/models, cross-project/sidechain conflicts, missing versus true-zero counters, nested cache nonaddition, overflows, invalid UTF-8, oversized lines, cumulative resource limits, unsafe filesystem entries, privacy redaction and no snapshot changes. Entry enumeration overflow fails closed before sorting. No file-level session binding was added: filenames are not trusted session identities in this flat observation schema.

Eight-language help now describes both Codex usage and selected Claude observations. Documentation distinguishes lexical cwd filtering from authenticated ownership, line length from line count, and report warnings from invalid-directory errors.

## Remaining boundaries

No new Git commit/push, remote CI run, GitHub release or npm publication was performed for this increment. The earlier remote CI success validates only the initial public commit, not these local changes. Actual Claude child/runtime verification and complete accounting remain future work.
