# Codex and Claude Code adapters

CodeBaton selects a configuration adapter, not an agent process. Run `codex` or `claude` yourself after initialization.

## Commands

```bash
# Legacy commands still select Codex.
node /path/to/codebaton/dist/cli/main.js init --profile pro --yes

# Add Claude Code without changing the Codex artifacts or fingerprint.
node /path/to/codebaton/dist/cli/main.js init --platform claude --dry-run
node /path/to/codebaton/dist/cli/main.js init --platform claude --yes
node /path/to/codebaton/dist/cli/main.js doctor --platform claude
claude

# Preview selected-platform cleanup.
node /path/to/codebaton/dist/cli/main.js clean --platform claude --dry-run
```

`--platform` accepts `codex` and `claude`. Omitted means `codex`. Claude's starter profile is `native`; `--profile pro` is not remapped to a Claude model matrix.

The Claude starter uses Auto with `model: inherit` for every child and no explicit effort. It works as a role configuration starter, but does not itself request different models. The main Claude session stays unchanged. No root agent, `settings.json`, permissions policy, model fallback, or credential file is created.

## One settings file, separate assignments

All examples below are `.baton/baton.yaml`. Existing top-level settings remain Codex-only. Claude uses `platforms.claude`. There is no `platforms.codex` alias for the legacy configuration.

### Existing Codex-only configuration

```yaml
mode: fixed
profile: pro
roles:
  reviewer:
    model_reasoning_effort: low
```

### Claude-only starter

```yaml
platforms:
  claude:
    mode: auto
    profile: native
```

### Coexistence with explicit Claude assignments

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

The aliases in this last example illustrate configuration syntax, not tested account access or resolved model identity. Pick values supported by your own account/model. Re-run `init --platform claude` after changing platform settings. As with Codex, files you edited directly are kept and reported instead of overwritten.

Adding the missing selected-platform configuration through `init` is an explicit confirmed write. It preserves the other platform's settings and YAML comments, but may normalize YAML formatting. Repeating init with an existing selected configuration leaves that settings text unchanged. Artifacts and fingerprints for the other platform remain byte-for-byte unchanged.

## Models, effort, and Fixed declarations

Claude effort values are `low`, `medium`, `high`, `xhigh`, and `max`. Omission inherits the session effort. Model-specific support remains unverified. Codex's `ultra` is rejected for Claude; no semantic conversion is performed.

For Claude `mode: fixed`, all five child roles must explicitly supply `model` and `effort`. The adapter accepts syntactically full native Claude IDs (`claude-...` containing a version digit, excluding `-latest`) rather than aliases or `inherit`. This is a validation rule, not proof that an ID exists, is immutable, or is available. Provider-qualified IDs are not covered by this initial adapter.

Regular `doctor --platform claude` validates those declarations and baseline integrity offline. It does **not** prove runtime Fixed enforcement. `doctor --platform claude --fixed`, `--online`, session-log flags, and `usage --platform claude` fail explicitly because Claude runtime evidence parsing is not implemented. They never fall back to Codex logs or run a Codex probe.

## Files and cleanup isolation

| Purpose | Codex | Claude Code |
|---|---|---|
| Child roles | `.codex/agents/*.toml` | `.claude/agents/*.md` |
| Skill | `.agents/skills/baton-orchestrator/SKILL.md` | `.claude/skills/baton-orchestrator/SKILL.md` |
| Project instructions | owned block in `AGENTS.md` | owned block in `CLAUDE.md` |
| Ownership baseline | `.baton/fingerprint.json` | `.baton/fingerprints/claude.json` |

The five child roles are explorer, researcher, worker, tester, and reviewer. Neutral role instructions are shared; platform-specific orchestration text is separate. Read-only Claude roles declare native tool allowlists. These declarations and role prompts are not an OS sandbox or verified permission boundary.

Cleanup reads only the selected platform's validated static ownership inventory. It does not depend on valid current YAML settings. Unknown, edited or unowned files remain. Only the selected owned block is removed from the shared instructions file; surrounding bytes remain. Shared YAML, other-platform files and other-platform fingerprints are preserved.

`--global --platform claude` uses `~/.claude/agents`, `~/.claude/skills` and the Claude fingerprint under `~/.baton/`. It does not write global `CLAUDE.md` or Claude settings. `CODEX_HOME` does not redirect Claude. A nonempty `CLAUDE_CONFIG_DIR` is rejected explicitly by this initial adapter rather than silently targeting the wrong directory.

## Verification boundary

The installed Claude Code version inspected for this adapter is 2.1.270. Native `claude plugin validate` can check actual generated agent files without a model request. A successful configuration check is not a model execution test.

Managed or CLI agent definitions, nested name precedence, organization model allowlists, invocation overrides, and `CLAUDE_CODE_SUBAGENT_MODEL_FORCE` can change which role/model runs. Claude log parsing, actual child model/effort verification, Claude usage accounting and six-role runtime acceptance remain future work. No Claude agent or model request was launched during this implementation.

Official reference: https://code.claude.com/docs/en/sub-agents (read 2026-09-14). Available fields and model precedence can change with version.
