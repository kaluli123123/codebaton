# Security policy

## Reporting

Do not post credentials, private logs, or exploitable sensitive details in a public issue. If GitHub private vulnerability reporting is enabled, use the repository Security tab to report privately. Otherwise open a minimal issue asking for a private contact channel without disclosing the vulnerability details. Private vulnerability reporting availability is not guaranteed.

This is an early-stage project without a guaranteed response time or supported-version security SLA. Use the latest reviewed revision and inspect generated changes before applying them.

## Trust boundaries

- CodeBaton writes local role configuration only after confirmation. Generated prompts and read-only tool declarations are not an OS sandbox.
- Filesystem guards reject unsafe paths and ordinary stale previews. They do not defend against hostile concurrent filesystem renames or provide multi-file transactional rollback.
- `doctor --online` explicitly launches `BATON_CODEX` or `codex` found on `PATH`, without a shell and with bounded execution. Only use a trusted executable and environment. This native process inherits the environment and can use its own authentication and network behavior. Offline commands do not launch model tasks.
- Usage reads local Codex session metadata and token records. Reports can contain project paths, session identifiers, model names and account-scoped quota information. Inspect and sanitize reports before sharing them.
- Model identifiers, effort declarations and configuration checks do not prove runtime routing, model access, or enforced permissions. Claude runtime verification and usage accounting are not implemented.

No project dependency installation hook downloads or runs a model runtime. `prepack` compiles the local TypeScript source; it does not publish a package or call a model.
