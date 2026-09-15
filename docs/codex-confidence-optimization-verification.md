# Codex confidence and test isolation: local verification

> Historical local verification checkpoint. Publication-status statements below describe the time of this verification, not the current branch or release status. Later commits and CI runs must be checked separately.

## Scope

This increment implements the first three approved optimization priorities: test environment isolation, unknown Codex usage when evidence is absent, and current YAML versus native declaration drift. Existing uncommitted Claude observed-counter work is preserved. Remaining optimization ideas are not included.

## Reproductions before fixes

- Original clean baseline: 117 tests passed.
- Existing CLI/dual-platform tests under a Japanese locale and nonempty synthetic Claude configuration override: 4 failed out of 10. Failures were an English-output assertion and normal Claude initialization unexpectedly taking the override rejection branch.
- New Codex discovery regressions: 9 failed before production changes. Empty evidence retained zero totals and discovery errors were silent.
- New doctor drift regressions: 14 failed, 2 passed before production changes. Expected drift checks were absent; Auto/global controls already passed.

## Changes and compatibility

A test-only launcher behind `npm test` supplies an isolated child environment for direct API tests. CLI helpers use stable temporary homes outside projects, isolated Codex homes, an English default and disabled native probes. Explicit test overrides remain possible. No product API bypass or parent environment mutation was introduced. `npm test -- test/file.test.ts` supports targeted isolated runs; bare `node --test` is not promised direct-API isolation. Caller-supplied HOME overrides remain the caller's responsibility, and SIGKILL cannot guarantee temporary-directory cleanup.

Codex discovery retains the existing Map collector API through a detailed discovery wrapper. The public usage report shape is unchanged. Generic warnings distinguish missing, non-directory, unreadable, empty/invalid metadata, project mismatch and date exclusions. No matching evidence yields null token, response and cost totals instead of zero. Valid zero observations remain zero; unpriced costs and unknown response counts stay null. Partial discovery keeps valid observed counts with explicit warnings. Existing token accounting, deduplication and cumulative fallback are not rewritten.

Codex doctor independently compares explicit native model/effort fields with current YAML-derived expectations. Ordinary doctor warns; explicit `--fixed` fails on this declaration drift. Actual declarations and installation hash state remain separate. Auto omissions and unmanaged global root configuration are not forced into new drift failures. No check writes files or claims runtime model verification.

## Final validation

- Stable-tree full suite through `npm test`: **150 passed, 0 failed, 0 skipped**, Node.js 24.19.0.
- Independent hostile-environment full suite: **150 passed, 0 failed, 0 skipped**. HOME, CODEX_HOME and Claude configuration targets were disposable synthetic fixtures; locale was Japanese and an ambient fake native probe was installed. All configuration/log sentinels remained byte-identical and the ambient probe was never invoked.
- Final build and archive verification passed. The **54-file** package installed outside the checkout from the existing offline npm cache; both adapters and eight-locale Claude JSON checks passed.
- Source hashes were unchanged during final clean-suite/package validation.
- New edge cases include real response and cumulative all-zero records, missing prices, known zero prices, empty JSON/snapshot parity, date/project precedence, partial discovery failures and declaration/baseline independence.
- Permission-based discovery cases were enforced on this host with zero skips. Those fixtures explicitly skip when permissions are not enforced; deterministic missing/non-directory cases remain available.
- Independent cross-review approved discovery, declaration drift, environment isolation and the updated contributor/adapter guidance.
- Diff whitespace checks passed. Best-effort source scan found no credential-shaped data or personal workstation paths; this is not universal secret detection.

## Delivery boundary

Changes are local and uncommitted. No new Git staging/commit/push, remote CI run, model probe, provider integration, dependency change, GitHub release or npm publication was performed. The cached package smoke uses the existing package-install mechanism, not a new project dependency. Earlier public CI validates the initial public commit only.

Clean-dist packaging, cold-cache CI validation, the Codex metadata UTF-8 chunk-boundary issue and broader CLI UX improvements remain separate future work. Historical verification reports retain their earlier scope and counts.
