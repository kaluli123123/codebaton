# Codex confidence and test isolation implementation plan

**Goal:** Implement the first three approved optimization priorities without expanding the CLI feature set or disturbing the existing local Claude increment.

**Baseline:** 117 tests pass normally. Running the existing CLI and dual-platform tests with Japanese locale and a nonempty synthetic Claude configuration override produced 4 failures out of 10: an English-output assertion and three expected-normal Claude initialization paths. No production changes preceded this reproduction.

## Scope and decisions

1. Test-only environment builder and launcher: stable temporary HOME outside the project, isolated CODEX_HOME, default English, cleared Claude override and guarded native executable selection; explicit test overrides apply last, including empty/undefined values. Every CLI helper uses the builder. The documented `npm test` entry point launches a sanitized child test runner so direct API tests are also isolated. Do not mutate product APIs or global process environment for test convenience. Bare `node --test` is not promised full direct-API environment isolation.
2. Codex discovery diagnostics: preserve the existing Map collector API and UsageReport JSON shape. Distinguish missing, non-directory, unreadable, empty, invalid metadata, unmatched project and date-filtered evidence through warnings. Partial discovery must not silently imply completeness. Empty matched evidence yields null token/response/cost totals; genuine zero observations and existing valid counts remain unchanged.
3. Codex doctor declaration drift: compare current YAML-derived expected model/effort against explicit native declarations independently of ownership hashes. Ordinary doctor warns; explicit `--fixed` fails on drift. Existing required-field validation and global/Auto inheritance semantics remain intact. Declarations remain native values, not substituted YAML values. No file writes, sandbox comparison or new runtime claims.

## Execution and ownership

- [x] Environment builder owns test helpers, the old standalone CLI helper, two raw Claude test spawns, new environment regressions and, as needed, the test-only launcher plus package test script.
- [x] Discovery builder owns Codex rollout discovery/report logic, minimal empty-report presentation and dedicated discovery regressions. No UTF-8/performance/policy refactor in this increment.
- [x] Doctor builder owns only the installation checker and dedicated declaration-drift regressions.
- [x] Each builder records failing regression evidence before production changes and then reruns the same tests.
- [x] Cross-review: environment builder reviews discovery/doctor; the other builders review environment isolation. Root resolves findings.
- [x] Root runs clean and hostile-environment complete suites, build and cached package smoke against a stable tree, then records actual results separately.

## Required checks

Test overrides must still exercise nonempty Claude config rejection, locale precedence, fake native probes and explicit HOME/CODEX_HOME behavior. Hostile parent fixtures live in disposable directories, never real user homes. Sentinel configuration and logs must stay untouched; child-only environment defaults must not read them.

Discovery cases include missing/non-directory/empty input, invalid metadata, another project, date exclusion, partial failure and real zero response/cumulative records. Preserve existing fixture totals, deduplication, guardian exclusions, unknown prices and JSON/snapshot consistency. Avoid permission tests that depend only on chmod behavior under a privileged user.

Doctor cases include YAML-only model/effort changes with intact baseline, native-only edits, matching YAML/native with a changed baseline, omitted Auto declarations, global missing root configuration, and unobserved roles. All checks preserve files and keep runtime evidence unverified.

## Non-goals and authorization

No UTF-8 fix, clean-build redesign, cold-cache CI change, broader help UX, new providers or runtime model calls. Preserve all preexisting uncommitted Claude code/docs/tests. No dependency installation, Git staging/commit/push or release is authorized by this implementation task; archive smoke may install only from the existing offline npm cache, as already documented.
