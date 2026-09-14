# CodeBaton

**Pass the baton between models, inside one coding agent.**

[![CI](https://github.com/kaluli123123/codebaton/actions/workflows/ci.yml/badge.svg)](https://github.com/kaluli123123/codebaton/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.18-green.svg)](package.json)

English · [简体中文](docs/i18n/README.zh-CN.md) · [繁體中文](docs/i18n/README.zh-TW.md) · [日本語](docs/i18n/README.ja.md) · [한국어](docs/i18n/README.ko.md) · [Deutsch](docs/i18n/README.de.md) · [Français](docs/i18n/README.fr.md) · [Español](docs/i18n/README.es.md)

CodeBaton generates native role configurations for **Codex** and **Claude Code**. Give exploration, implementation, testing, and review their own model declarations. Keep local edits safe, and distinguish what is configured from what runtime evidence actually shows.

It is a local CLI, not another agent runtime: no model proxy, custom scheduler, or cloud dashboard. You still run `codex` or `claude` yourself.

> **Early-stage project.** Source installation is available; the package is not published to npm. Claude Code support covers offline configuration and checks, not verified runtime model routing.

## What works

| Capability | Codex | Claude Code |
|---|---|---|
| Native role files and delegation Skill | Yes | Yes |
| Offline configuration and ownership checks | Yes | Yes |
| Safe updates and selected-platform cleanup | Yes | Yes |
| Observed model/effort comparison from logs | Yes, with evidence limits | Not implemented |
| Local token usage and optional cost estimates | Yes | Not implemented |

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

## Quick start

Run these commands from the project you want to configure:

```bash
# Preview first. Codex is the default platform.
baton init --profile pro --dry-run
baton init --profile pro --yes
baton doctor

# Add Claude Code without replacing Codex files.
baton init --platform claude --yes
baton doctor --platform claude

# The native executor still runs the agent.
codex
# or: claude
```

Then inspect available Codex evidence or preview cleanup:

```bash
baton doctor --fixed
baton usage --since 2026-09-14
baton clean --platform claude --dry-run
```

`--yes` confirms writes without an interactive prompt. Cleanup preserves edited and unowned files. Without `--yes`, confirmations default to **No**.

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
- Claude's main model/settings are untouched. Native directory validation does not prove actual role/model/effort behavior. Claude runtime `--fixed`, `--online`, and `usage` requests are rejected explicitly.
- CodeBaton does not manage credential files. An opt-in `doctor --online` invokes the native Codex executable, which inherits the environment and can use native authentication. `BATON_CODEX` selects that trusted executable.
- Unknown counters/prices stay unknown, not zero. Quota windows are account-wide; optional local prices produce estimates, not invoices.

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
