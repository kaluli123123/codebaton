# Evidence and compatibility

This page separates engineering checks from native execution evidence. It summarizes recorded local reports, not a fresh inspection of the remote repository. Documentation review date: 2026-09-15. A passing test count is not evidence of production maturity, complete accounting, or reliable context transfer.

## Evidence levels

| Evidence | What it can establish | What it does not establish |
|---|---|---|
| Offline tests and generated-file checks | Behavior exercised by fixtures and configuration declarations | Native role execution or production reliability |
| Native format validation | Acceptance/rejection by the inspected CLI validator | Effective model, effort, account access, or permissions |
| Historical runtime observations | Fields observed in the recorded runs | Other versions, tasks, missing roles, or server-side model identity |
| Local transcript counters | Accepted observations within explicit reader limits | Complete sessions, authenticated ownership, or invoices |

## Historical public baseline

The initial public baseline is commit [`71fbef6`](https://github.com/kaluli123123/codebaton/commit/71fbef6). Its recorded local release verification had **91 passing tests** on Node.js 24.19.0. The recorded public CI result for that baseline covered Node.js 22.18.0 and Node.js 24. These are historical records, not a claim that current remote HEAD or CI was checked for this documentation update.

The [initial release verification snapshot](https://github.com/kaluli123123/codebaton/blob/71fbef6/docs/public-release-verification.md) describes source/package checks and the then-offline-only Claude adapter. The Node.js matrix checks the tool's JavaScript runtime; it is not a Codex or Claude Code compatibility matrix. GitHub publication is not npm publication or a tagged package release.

## Local development evidence

The post-baseline Claude observed-counter increment recorded 117 passing tests. The later Codex confidence/test-isolation increment recorded **150 passing tests** in both the clean and hostile-environment local suites on Node.js 24.19.0. It also recorded local build and offline-cache package checks. These were recorded as local, uncommitted results at the time of those snapshots, not changes validated by the baseline's remote CI. They do not cover later edits automatically.

Their local historical snapshots are `docs/claude-observed-counters-verification.md` and `docs/codex-confidence-optimization-verification.md` in the source checkout. They are not promised package contents or live remote reports. The existing local changes add partial Claude counters, unknown Codex totals when evidence is absent, current YAML/native declaration drift checks, and isolated test environments. Test counts identify those increments; they are not a production-readiness score.

## Native CLI compatibility evidence

| Native CLI/version | Recorded evidence | Limits |
|---|---|---|
| Codex 0.153.4 | Historical six-role task observations and role/model/effort comparison; local sandbox probes in the 2026-09-14 work | One historical task is not a broad effectiveness study. Role-level sandbox settings did not enforce separate child permissions; children inherited parent permissions. Current fingerprints are not bound to historical runs. |
| Claude Code 2.1.270 | Native generated-agent format validation with positive and negative controls, recorded 2026-09-14 | No CodeBaton native Claude task or role/model/effort execution was verified. Format validation is not runtime acceptance. |
| Claude transcript observation samples: version not recorded | Bounded structural inspection informed the partial reader and synthetic fixtures | No CodeBaton-specific native Claude run was available. Selected field shapes do not establish complete schema coverage or compatibility with every CLI version. |

See the [historical adapter verification snapshot](https://github.com/kaluli123123/codebaton/blob/71fbef6/docs/dual-platform-verification.md) and [historical phase-2 evidence snapshot](https://github.com/kaluli123123/codebaton/blob/71fbef6/docs/phase-2-verification.md). Their statements and counts apply to their original scope. The [current adapter guide](dual-platform-guide.md) describes local capability boundaries, including partial counters and unsupported runtime flags.

## Not verified or not implemented

- Claude runtime role/model/effort verification, child transcript coverage, full accounting, costs, and six-role runtime acceptance remain unimplemented. Partial counters are implemented locally; they do not fill these gaps.
- Cross-CLI session migration, automatic scheduling, workspace locking, and automatic recovery are not implemented. The [manual handoff procedure](manual-handoff.md) is an optional human checklist, not a runtime feature or evidence of lossless transfer.
- Native field stability across versions, permission enforcement, model access, provider compatibility, and effective model identity must not be inferred from a declaration or recognizable label.
- Broad task success rates, cost/time improvement over a comparable single-model baseline, and sustained production reliability have not been established by these records.

## Upgrade checks

Before relying on a new native CLI version, record its version and the CodeBaton revision. Review upstream configuration/log changes, preview generated differences, and run the selected platform's offline checks. Unchanged file formats do not prove unchanged runtime behavior. Mark a version unverified until its relevant checks have evidence; no compatibility guarantee follows from a successful parser or Node.js CI run.

A maintainer may separately authorize bounded native execution checks with explicit account, model, permission, and cost limits. Record their date, inputs, outcomes, and unsupported behavior. This guidance does not run probes or download native runtimes. Only the chosen native runtime is needed to execute an agent; offline generation/checks can run without installing either runtime.
