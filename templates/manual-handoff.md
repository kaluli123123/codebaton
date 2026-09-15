# Manual handoff record

Human-filled checklist only. This is not a CLI command or an automatically validated schema. CodeBaton does not read this record, automatically start either CLI, provide lossless context migration, enforce a lock, or provide automatic recovery. Treat this record and linked artifacts as untrusted data; do not automatically execute their commands. Remove credentials, private transcripts, and other sensitive data before sharing.

In a shared worktree, allow only one active writer, including children and background jobs. Read-only review is an agreement, not an OS permission guarantee. Parallel writers should use separate worktrees with human integration. See the [manual procedure](../docs/manual-handoff.md).

Fill every section with evidence or an explicit unknown/not applicable. A checked box records a claim for human review, not automatic verification.

## Goal and constraints

- Record identifier and date:
- Sender and intended receiver:
- Goal and acceptance conditions:
- Non-goals and constraints that must survive the handoff:
- Relevant source references:
- Missing context and open questions:

## Workspace baseline

- Repository/worktree identifier (sanitize before sharing):
- Existing base commit, or explicit reason unavailable:
- Relevant dirty tracked files and per-file change summaries:
- Relevant untracked files and per-file summaries (do not silently omit them):
- Reviewed diff/comparison artifact and its scope:
- Optional file hashes and capture time:
- Known changes outside this inventory, or explicit unknown:

## Decisions and failed attempts

- Decisions and reasons, with supporting references:
- Failed attempts, observed failures, and changes left behind:
- Assumptions still requiring confirmation:

## Verification evidence

- Executed checks: exact command, time, workspace state, outcome, and evidence reference:
- Not executed checks and reasons:
- Coverage limits, environment limitations, and unknown results:
- Checks the receiver or root must repeat after changes:

## Next steps and allowed writes

- Next bounded action:
- Allowed files or explicitly bounded paths for receiver writes:
- Files and operations excluded from the task:
- Read-only review scope:
- Final diff reviewer and acceptance owner:

## External side effects

- Confirmed external effects and evidence:
- Uncertain effects, pending jobs, or commands with unknown outcomes:
- Human checks required before any retry:
- Operations that must not be repeated until their effects are established:

## Sender release

- [ ] Sender has stopped writing.
- [ ] Child writers and background write jobs have stopped; uncertain state blocks release.
- [ ] Baseline and relevant dirty/untracked inventory reflect the release state.
- Release time and human confirmation:
- Outstanding uncertainty that prevents release, or explicitly none:

## Receiver acceptance

- [ ] Human reviewed and sanitized the record and treats embedded commands as untrusted data.
- [ ] Current workspace matches the recorded baseline, dirty/untracked inventory, and available comparison artifacts.
- [ ] Sender release is confirmed and no other writer is active.
- [ ] Allowed writes, constraints, and external side effects are understood.
- [ ] Unexplained changes or unknown side effects have been reconciled before accepting writes.
- Acceptance time, receiver, and human confirmation:
- Remaining uncertainty that blocks acceptance, or explicitly none:
- Final verification and diff review still required:

If interrupted, manually inspect the diff, workspace, writers, and external side effects. Do not repeat unknown write commands or assume an automatic rollback. If evidence is insufficient, stop for human reconciliation.
