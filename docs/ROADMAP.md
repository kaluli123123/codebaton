# Roadmap and capability boundaries

See [evidence and compatibility](evidence-and-compatibility.md) for the historical public baseline, local development evidence, and native CLI version limits. Node.js CI results are not native CLI compatibility evidence.

## Available locally

- Codex native role generation, project/global installation, offline doctor, observed Fixed comparison, usage reports and conservative cleanup.
- Claude Code native child-role generation, independent platform configuration/ownership, offline doctor and conservative cleanup.
- Claude explicit-input, read-only observed transcript counters via `usage --platform claude --sessions-dir /path/to/project-logs`. Only top-level regular JSONL files are read; no recursion, home discovery, configuration reads, snapshots, or model calls. Coverage is always partial, separate from parse integrity. Four raw counters remain separate; unknowns are not zero, and no accepted records yields `null` counters. Project `cwd` and `isSidechain: false` are metadata filters, not authenticated ownership or root-session proof. Cross-file conflicts stay conservative and model labels do not verify actual model identity. See the [guide](dual-platform-guide.md) for input, privacy, and resource limits.
- Eight-language README introductions and CLI help/common notices. Detailed diagnostics and engineering documents remain English.

## Optional manual procedure

The [manual cross-CLI handoff guide](manual-handoff.md) and [human-filled record](../templates/manual-handoff.md) document a single-writer convention for a shared worktree. They do not start either CLI, migrate sessions, preserve context without loss, acquire locks, or provide automatic recovery. CodeBaton does not load or enforce these records. Parallel writers should use separate worktrees with human integration; read-only review remains an agreement, not an OS guarantee.

## Planned, not verified or implemented

- Claude child transcript coverage, effective runtime role/model/effort evidence, cost estimates, and six-role runtime acceptance. The current partial reader does not implement these. Claude `doctor --fixed`, `doctor --online`, and `doctor --sessions-dir` remain rejected; Claude usage does not support `--since` or a nonempty `CLAUDE_CONFIG_DIR`. Codex usage, date filtering, prices, and snapshots remain unchanged.
- Third-party provider compatibility. Exact provider scope and Responses streaming/tool support must be established before model access or cost claims. No gateway/proxy is built by CodeBaton.
- Additional tested profiles, historical config/run binding, richer configuration layering and interactive diff merging.
- npm publication and tagged package releases after release-specific validation and maintainer approval.

## Not implemented and not a committed roadmap item

Cross-CLI automatic handoff/scheduling and context migration are not implemented or committed roadmap items. The manual checklist does not validate handoff quality. There is no workspace lock or automatic recovery, and no automatic handoff implementation is promised.

## Project principles

Native runtimes execute the agent. CodeBaton declares configuration and reports visible evidence. Unknowns stay unknown; aliases are not immutable identities; read-only instructions are not OS isolation. Shared role purpose does not imply cross-platform parameter equivalence.

Historical implementation and verification reports are retained as snapshots of their stated scope. Counts and no-publication statements in those reports describe that earlier validation stage, not the current repository state. Public fixtures use pseudonymous identifiers and omit private task bodies.
