# CodeBaton

> **Archived on 2026-12-22. This project is no longer maintained.**
>
> - By default, `baton doctor` checks files only. `ok` does not mean that a role was loaded or that its model is available. Codex skips project roles in untrusted projects, and `doctor` does not detect that.
> - Claude Code commands stop with an error when `CLAUDE_CONFIG_DIR` is set.
> - Last checked versions: Codex 0.179.0 (role loading only) and Claude Code 2.1.270 (generated file format only).
> - Alternatives: [agnix](https://github.com/agent-sh/agnix) checks agent configuration files, [rulesync](https://github.com/dyoshikawa/rulesync) generates them, and `/tasks` in Claude Code shows the model a subagent is running on. We have not tested agnix or rulesync.
> - The npm package named `codebaton` is an unrelated project.

**Native role configuration and evidence checks for Codex or Claude Code.**

[![CI](https://github.com/kaluli123123/codebaton/actions/workflows/ci.yml/badge.svg)](https://github.com/kaluli123123/codebaton/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.18-green.svg)](package.json)

English · [简体中文](docs/i18n/README.zh-CN.md) · [繁體中文](docs/i18n/README.zh-TW.md) · [日本語](docs/i18n/README.ja.md) · [한국어](docs/i18n/README.ko.md) · [Deutsch](docs/i18n/README.de.md) · [Français](docs/i18n/README.fr.md) · [Español](docs/i18n/README.es.md)

CodeBaton generates native role configurations for **Codex** and **Claude Code**. Give exploration, implementation, testing, and review their own model declarations. Keep local edits safe, and distinguish what is configured from what runtime evidence actually shows.

It is a local CLI, not another agent runtime: no model proxy, custom scheduler, or cloud dashboard. You still run `codex` or `claude` yourself. **CodeBaton does not transfer sessions or conversation history between Claude Code and Codex, automatically switch executors, or recover interrupted tasks.**

> **Early-stage project.** Source installation is available; the package is not published to npm. Claude Code supports offline configuration/checks and partial observed transcript counters, not verified runtime model routing.

Evidence is version-specific. The CI badge does not validate unpublished local changes or native CLI compatibility. See the [dated evidence and compatibility matrix](docs/evidence-and-compatibility.md); local test counts are not production reliability or context-retention benchmarks.

## Why CodeBaton

- **Keep your native workflow.** Generate role files, then run `codex` or `claude` yourself. CodeBaton adds no scheduler or model proxy.
- **Preview changes and preserve local edits.** Ownership-aware updates and cleanup protect edited or unowned configuration content. These checks are not workspace locks or transactions.
- **Separate intent from evidence.** Check configured intent, native declarations, and available observations separately. Unknown usage stays unknown, not zero; partial Claude counters do not prove runtime model routing.
- **Adopt one platform at a time.** Generate and check configurations offline without installing both native CLIs. Help and common notices support eight languages, not every technical diagnostic.
- **Inspect and adapt the tool.** CodeBaton uses Apache-2.0, permitting inspection, modification, and redistribution under its terms. This does not grant access to native models or make their use free.

### When another approach fits

For a few fixed roles, handwritten native configuration may be enough. If you need automatic task execution and recovery, provider switching, a GUI, or dedicated detailed usage analysis, consider tools built for those needs. CodeBaton focuses on role configuration and bounded evidence checks, not a complete execution harness or accounting system.

## What works

| Capability | Codex | Claude Code |
|---|---|---|
| Native role files and delegation Skill | Yes | Yes |
| Offline configuration and ownership checks | Yes | Yes |
| Safe updates and selected-platform cleanup | Yes | Yes |
| Observed model/effort comparison from logs | Yes, with evidence limits | Not implemented |
| Local token usage and optional cost estimates | Yes | Partial observed counters only; no estimates |

The five child roles are `explorer`, `researcher`, `worker`, `tester`, and `reviewer`. Codex uses the `pro` profile. Claude starts with `native` Auto: children inherit the session model unless you explicitly override them. No model names or effort levels are translated between platforms.

## Install from source

Requires **Node.js ≥22.18** and npm.

```bash
git clone https://github.com/kaluli123123/codebaton.git
cd codebaton
npm ci
npm run build
npm link
```

`npm link` makes `baton` available locally. Alternatively, run `node /path/to/codebaton/dist/cli/main.js` instead of `baton`.

## Quick start: choose one platform

You do **not** need both native CLIs. CodeBaton can generate files and run offline checks before a native runtime is installed. To execute an agent, separately install and authenticate the CLI you choose with an account that can use its models. CodeBaton does not install runtimes or manage authentication.

Run the chosen path from the project you want to configure. Review the dry-run output before confirming writes.

### Codex path

For native installation and authentication, follow the [Codex CLI instructions](https://developers.openai.com/codex/cli). Claude Code is not required.

```bash
cd /path/to/your/project
baton init --profile pro --dry-run
baton init --profile pro --yes
baton doctor
# Start the native executor yourself.
codex
```

### Optional Claude Code path

For native installation and authentication, follow the [Claude Code quickstart](https://code.claude.com/docs/en/quickstart). Codex is not required. The default `native` Auto starter inherits the session model; it does not automatically request multiple different models.

```bash
cd /path/to/your/project
baton init --platform claude --dry-run
baton init --platform claude --yes
baton doctor --platform claude
# Start the native executor yourself.
claude
```

Offline doctor success checks declarations and local evidence, not account access or successful native role execution. Adding the other adapter later is optional and preserves the selected platform's ownership boundaries.

### Optional diagnostics: choose the matching platform

These are optional follow-up commands, not another requirement to install both CLIs.

```bash
# Codex only.
baton doctor --fixed
baton usage --since 2026-09-14
```

```bash
# Claude Code only. Select your project logs explicitly.
baton usage --platform claude --sessions-dir /path/to/project-logs --json
baton clean --platform claude --dry-run
```

`--yes` confirms writes without an interactive prompt. Cleanup preserves edited and unowned files. Without `--yes`, confirmations default to **No**.

## Partial Claude transcript counters

Claude `usage` requires an explicit `--sessions-dir` project-log directory and is read-only. It reads only top-level regular JSONL files, without recursion, home-directory discovery, or configuration reads. Record `cwd` must match the canonical current project exactly and `isSidechain` must be `false`: these are metadata filters, not authenticated ownership or proof of a root session. Coverage is always partial; parse integrity is reported separately. Cross-file duplicates are deduplicated conservatively; missing, invalid, or conflicting counters remain unknown, not zero. With no accepted records, counters are `null`, not zero usage.

The four raw counters remain separate: `input_tokens`, `output_tokens`, `cache_creation_input_tokens`, and `cache_read_input_tokens`. There are no derived totals, costs, cache arithmetic, effort/role attribution, quota reports, or snapshots. By-model labels use restricted recognizable syntax; custom or unrecognized labels are redacted as unknown, not verified model identities. Text and JSON expose only report metadata, never raw paths, session/request/message IDs, or content. The bounded reader rejects links and nonregular files and limits cumulative bytes, line length, files, identities, and models; warnings never imply full coverage. Claude `--since` and a nonempty `CLAUDE_CONFIG_DIR` are rejected before reads. Codex usage, `--since`, prices, and snapshots are unchanged.

## One settings file, independent models

`.baton/baton.yaml` keeps legacy Codex settings at the top level and Claude settings under `platforms.claude`:

```yaml
mode: fixed
profile: pro
platforms:
  claude:
    mode: auto
    profile: native
    roles:
      worker:
        model: sonnet
        effort: high
      reviewer:
        model: opus
        effort: low
```

These Claude aliases are **examples**, not promises about account access or immutable model identity. The default starter does not set them. Re-run the selected platform's `init` after editing settings; directly edited role files are kept rather than overwritten.

Codex writes `.codex/agents/*.toml`; Claude writes `.claude/agents/*.md`. Their ownership fingerprints are separate. Adding a platform can normalize shared YAML formatting while preserving existing settings and comments. Repeated initialization leaves existing selected settings unchanged.

See the [dual-platform guide](docs/dual-platform-guide.md) for global paths, explicit Fixed declarations, and cleanup rules.

## Eight languages

README introductions, CLI help, and common human-facing notices support:

`en` · `zh-CN` · `zh-TW` · `ja` · `ko` · `de` · `fr` · `es`

```bash
baton --lang ja --help
baton init --platform claude --lang zh-CN --dry-run
CODEBATON_LANG=de baton --help
```

Selection: `--lang` → `CODEBATON_LANG` → English. Invalid explicit tags are rejected; an unsupported environment value falls back to English. Confirmation input remains `y`/`yes` with a default-negative `[y/N]` prompt.

**Localization boundary:** commands, config keys, model IDs, paths, JSON output, generated agent instructions, and detailed technical/native diagnostics remain English or unchanged. Detailed engineering guides and evidence reports are currently in English. This is not a claim that every diagnostic is translated.

## Safety and evidence limits

- CodeBaton preserves user edits, rejects unsafe links, and removes only unchanged owned content. Its filesystem guards are **not** a sandbox against hostile concurrent renames.
- Fixed checks compare declarations and available observations; current fingerprints are not bound to historical runs. Missing roles and server-side routing are not proven.
- Codex 0.153.4 local probes found role-level sandbox settings did not enforce separate child permissions. Read-only instructions are not an OS security boundary.
- Claude's main model/settings are untouched. Native directory validation and observed counters do not verify runtime role/model/effort behavior. Claude `doctor` still rejects `--fixed`, `--online`, and `--sessions-dir`; no model calls are made.
- CodeBaton does not manage credential files. An opt-in `doctor --online` invokes the native Codex executable, which inherits the environment and can use native authentication. `BATON_CODEX` selects that trusted executable.
- Unknown counters/prices stay unknown, not zero. Quota windows are account-wide; optional local prices produce estimates, not invoices.

## Manual handoff and shared workspaces

If you choose to switch tools yourself, use the [manual handoff checklist](docs/manual-handoff.md) and [blank handoff record](templates/manual-handoff.md). They organize reviewable task state; they do not migrate a session. CodeBaton does not fill, validate, or enforce the record. The receiving assistant must recheck the current baseline, relevant files, pending changes and evidence rather than trust a summary or a previous "done" claim.

Use one active writing CLI per worktree. Stop the previous writer and its in-flight tasks before transferring responsibility; coordinate that handoff explicitly. For parallel cross-CLI work, use separate worktrees and human-reviewed integration. These are operating rules, not locks or automatic isolation. Configuration ownership protects CodeBaton-generated files, not concurrent business-code edits. No lossless context, conflict-free parallel writing, transactional rollback or automatic recovery is promised.

## Development and verification

```bash
npm test
npm run build
npm pack --dry-run
```

Tests cover both platforms, ownership safety, locale behavior, and log parsing. Historical Codex six-role totals matched the reference script exactly. See [verification reports](https://github.com/kaluli123123/codebaton/blob/main/docs/dual-platform-verification.md), [the roadmap](docs/ROADMAP.md), and [contributing](CONTRIBUTING.md).

## License and references

[Apache-2.0](LICENSE). See [third-party notices](THIRD_PARTY_NOTICES.md).

- [codex-astra-luna-orchestrator](https://github.com/donvito/codex-astra-luna-orchestrator): role-matrix and usage-accounting reference.
- [Pilot Shell](https://pilot-shell.com/): installation and transparent-reporting behavior reference; no Pilot source code or prompts are distributed here.

CodeBaton is independent and is not endorsed by these projects, OpenAI, or Anthropic.
