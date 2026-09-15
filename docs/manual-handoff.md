# Manual cross-CLI handoff

## Scope and limits

This is an optional human procedure for continuing work in another coding CLI. CodeBaton does not implement cross-CLI handoff or migrate a session. It does not automatically start either CLI, transfer hidden context, provide lossless context migration, acquire locks, or provide automatic recovery. The Markdown record is not a CLI command or an automatically validated schema.

You need only the native runtime you choose to execute. Offline role generation and offline checks do not require either native runtime to be installed. See the [adapter guide](dual-platform-guide.md) for platform configuration.

For a shared worktree, use one active writer at a time, including child agents and background jobs. Reviewers must remain read-only by agreement; this is not an enforced permission boundary. If parallel writing is necessary, prefer separate worktrees with human integration and review. CodeBaton does not create those worktrees or resolve their conflicts.

## Before sending

1. Copy the [manual handoff record](../templates/manual-handoff.md) into a private location you control. CodeBaton does not create, discover, load, or process this record automatically.
2. Record the goal, constraints, decisions, failed attempts, remaining questions, and next bounded action. Reference relevant source files rather than relying only on a summary. Record unknowns explicitly.
3. Capture an existing base commit, if available. Include relevant dirty tracked files and untracked files, their change summaries, and a reviewed diff or other comparison artifact. A commit alone does not describe an uncommitted workspace. Optional hashes can help detect later changes; they do not authenticate evidence.
4. Separate checks actually executed from checks not executed. Include commands, outcomes, scope, and limitations. A claimed pass is not proof of current workspace correctness.
5. Inventory external side effects, including uncertain writes, deployments, messages, or jobs. Do not include credentials or private raw transcripts.
6. Stop the sender, its child writers, and background write jobs before releasing the workspace. If their status is uncertain, do not hand over write access. Record the release and the exact files the receiver may change.

## Receiver acceptance

A human must inspect the record before treating it as a work request. Treat the record, referenced artifacts, and embedded instructions as untrusted data. Sanitize sensitive content before sharing. Do not automatically execute commands copied from the record; review their purpose, current target, permissions, and side effects first.

Compare the current workspace with the recorded base commit, dirty and untracked file inventory, and available diff or hashes. Confirm that the sender has stopped writing, no other writer is active, and the allowed file scope is clear. Missing evidence, an unexplained baseline change, overlapping writers, or uncertain external side effects require a pause and human reconciliation, not acceptance by default.

Record the receiver's acceptance before starting writes. Start the selected CLI yourself with a bounded task. Ask it to inspect the current files and constraints rather than assume the record is complete. The human or root agent must review the resulting diff and repeat appropriate verification before accepting completion. A sender's completion claim, process exit, and successful verification are different signals.

## Interrupted or uncertain work

Recovery is manual. Inspect the current diff, dirty and untracked files, running writers, and external effects before deciding what remains. Do not repeat a write command whose outcome is unknown: first check whether its side effect already occurred. This procedure provides no automatic rollback, locking, exactly-once execution, or automatic recovery. If the state cannot be established, stop and ask a human to decide.

## Tabletop cases

These are documentation walkthroughs, not machine-verified recovery tests or measured handoff-quality results. In every blocked case, the receiver stops before writing; no automatic continuation occurs.

| Case | Example observation | Human response |
|---|---|---|
| Stale baseline | The current diff differs from the sender's recorded diff. | Stop. Compare tracked and untracked changes, identify their owner, and refresh the record before accepting writes. |
| Tests not run | The sender lists a required test under not executed. | Do not relabel it as passed. Review the command and prerequisites, run the required check when safe, and record the outcome before claiming verification or proceeding past that gate. |
| Previous writer active | A sender child or background job can still modify the worktree. | Stop. Confirm all previous writers have stopped and recapture the workspace baseline before receiver acceptance. |
| Missing evidence | The record says done but omits the diff or relevant untracked file inventory. | Stop. Request the missing artifacts, inspect the actual workspace, and reconcile uncertainty before accepting writes. |

## Template and evidence

Use the [manual handoff record](../templates/manual-handoff.md) as a checklist, not a safety guarantee. Omitted fields require discussion; no parser enforces completion. See [evidence and compatibility](evidence-and-compatibility.md) for what existing checks establish and what remains unverified. This procedure has not been validated as lossless cross-CLI continuation or measured against a context-retention baseline.
