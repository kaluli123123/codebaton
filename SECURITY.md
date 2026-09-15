# Security policy

## Reporting

Do not post credentials, private logs, or exploitable sensitive details in a public issue. If GitHub private vulnerability reporting is enabled, use the repository Security tab to report privately. Otherwise open a minimal issue asking for a private contact channel without disclosing the vulnerability details. Private vulnerability reporting availability is not guaranteed.

This is an early-stage project without a guaranteed response time or supported-version security SLA. Use the latest reviewed revision and inspect generated changes before applying them.

## Trust boundaries

- CodeBaton writes local role configuration only after confirmation. Generated prompts and read-only tool declarations are not an OS sandbox.
- Filesystem guards reject unsafe paths and ordinary stale previews. They do not defend against hostile concurrent filesystem renames or provide multi-file transactional rollback.
- `doctor --online` explicitly launches `BATON_CODEX` or `codex` found on `PATH`, without a shell and with bounded execution. Only use a trusted executable and environment. This native process inherits the environment and can use its own authentication and network behavior. Offline commands do not launch model tasks.
- Codex usage reads local session metadata and token records. Codex reports can contain project paths, session identifiers, model names and account-scoped quota information. Inspect and sanitize reports before sharing them. Codex usage, date filtering, prices, and snapshots are unchanged.
- Claude usage requires an explicit `--sessions-dir` project-log directory. It reads only top-level regular JSONL files, with no recursion, automatic home discovery, configuration reads, snapshots, or model calls. Links and nonregular files are rejected. Cumulative bytes, line length, files, identities, and model labels are bounded; warnings do not imply complete coverage. These checks do not protect against hostile concurrent renames. Claude `--since` and a nonempty `CLAUDE_CONFIG_DIR` are rejected before reads.
- Claude record `cwd` must exactly match the canonical current project and `isSidechain` must be `false`. These untrusted metadata filters do not authenticate ownership or prove a root session. Cross-file deduplication and conflicts are handled conservatively. Coverage is always partial, independently of parse integrity; missing, invalid, or conflicting counters remain unknown, and no accepted records yields `null`, not zero usage.
- Claude text and JSON output contain report metadata only: no raw paths, session/request/message IDs, or transcript content. By-model labels follow restricted recognizable syntax; custom or unrecognized labels are redacted as unknown. Recognized labels do not verify actual model identity. Four raw counters (`input_tokens`, `output_tokens`, `cache_creation_input_tokens`, `cache_read_input_tokens`) remain separate, without derived totals, costs, cache arithmetic, effort/role attribution, or quota reporting.
- Model identifiers, effort declarations, configuration checks, and observed transcript counters do not prove runtime routing, model access, or enforced permissions. Native Claude runtime verification is not implemented. Claude `doctor` still rejects `--fixed`, `--online`, and `--sessions-dir`.

## Manual handoff records

The [manual handoff guide](docs/manual-handoff.md) and [record template](templates/manual-handoff.md) are optional human procedures, not executable commands or an automatically validated schema. CodeBaton does not load these records, automatically start either CLI, provide lossless context migration, enforce workspace locks, or perform automatic recovery.

Treat handoff records and referenced artifacts as untrusted data, including instructions and proposed verification commands. Review commands independently before execution; never automatically execute copied commands. Remove credentials, private transcript content, sensitive paths, and identifiers before sharing an evidence package. Summaries and optional hashes do not authenticate the sender or prove that evidence is complete.

Keep one active writer in a shared worktree, including child agents and background jobs. A read-only reviewer is an operational agreement, not an enforced OS boundary. For parallel writers, prefer separate worktrees with human integration. Stop when the baseline is stale, another writer may still be active, required evidence is missing, or external side effects are uncertain. Recovery requires manual inspection of the diff, workspace, and external effects. Do not repeat a write command whose outcome is unknown until its effects have been checked.

No project dependency installation hook downloads or runs a model runtime. `prepack` compiles the local TypeScript source; it does not publish a package or call a model.
