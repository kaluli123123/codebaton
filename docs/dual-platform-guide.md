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

## Codex declaration drift and missing evidence

Codex `doctor` compares explicitly declared native model and effort fields with the current YAML-derived expectations, independently of installation hashes. Ordinary checks warn about declaration drift; explicit `--fixed` makes that drift a failure. This is YAML-versus-file drift, not a runtime model mismatch. The inspection never writes configuration. Auto fields omitted for inheritance and the unmanaged global root configuration are not turned into new drift failures; existing field-validation rules still apply.

Codex `usage` distinguishes missing, non-directory, unreadable, empty or invalid session sources from unmatched project/date evidence through diagnostic warnings. When no matching counted evidence is available, token, response and cost totals are unknown (`null` in JSON), not zero consumption. Real zero counters remain zero; missing prices remain unpriced. Partial discovery warnings do not erase valid observed counters or prove complete coverage. Existing JSON fields and snapshot behavior remain unchanged.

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

Regular `doctor --platform claude` validates those declarations and baseline integrity offline. It does **not** prove runtime Fixed enforcement. Claude `doctor` still rejects `--fixed`, `--online`, and `--sessions-dir`. These requests never fall back to Codex logs or run a Codex probe. The narrow read-only Claude `usage` reader below does not implement native runtime verification.

## Partial observed Claude transcript counters

Run from the project whose metadata you want to filter:

```bash
baton usage --platform claude --sessions-dir /path/to/project-logs --json
```

Omit `--json` for text. `--sessions-dir` is mandatory and must name an explicit project-log directory, not a home or projects parent directory for automatic discovery. The command reads only top-level regular JSONL files. It does not recurse into child transcripts, discover logs in home directories, read configuration, write snapshots, or call a model. Claude `--since` and a nonempty `CLAUDE_CONFIG_DIR` are rejected before reads. Codex usage, date filtering, prices, and snapshot behavior are unchanged.

### Selection and uncertainty

- Each accepted record must have a recorded `cwd` that lexically normalizes to the trusted canonical current project and `isSidechain: false`. The reader does not resolve the logged path with `realpath`. A containing directory name does not establish project membership. These fields are untrusted metadata filters, not authenticated ownership or proof that the record came from a root session.
- Cross-file identities are deduplicated conservatively. Conflicting observations do not become reliable counts. Missing, invalid, or conflicting counters stay unknown rather than becoming zero. No accepted records produces `null` counters, not a claim of zero usage.
- Coverage is **always partial**, even with no parse warnings. Parse integrity is a separate result; successful parsing does not prove complete sessions, all children, or total account usage.
- Four raw counters remain separate: `input_tokens`, `output_tokens`, `cache_creation_input_tokens`, and `cache_read_input_tokens`. No derived total, cost estimate, cache addition/subtraction, effective effort, role attribution, or quota report is produced.
- By-model labels use restricted recognizable syntax. Custom or unrecognized labels are redacted as unknown. A recognizable label is an observation, not verified actual model identity, access, or routing.

### Bounded, metadata-only reporting

The reader rejects links and nonregular files and bounds cumulative bytes, line length, files, identities, and models. Rejected entries or records, malformed data, and limits produce report warnings. An invalid or unsafe input directory fails with a sanitized error. Warnings never imply full coverage. Its filesystem checks are not a sandbox against hostile concurrent renames.

Both text and JSON contain report metadata only, not raw paths, session/request/message IDs, or transcript content. No snapshot is written. These output limits do not authenticate the input records or establish child-role coverage. Native Claude role/model/effort execution verification remains unimplemented.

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

Managed or CLI agent definitions, nested name precedence, organization model allowlists, invocation overrides, and `CLAUDE_CODE_SUBAGENT_MODEL_FORCE` can change which role/model runs. The partial observed transcript counters above do not verify these effects. Child transcript coverage, actual child role/model/effort verification, Claude costs, and six-role runtime acceptance remain future work. No native Claude runtime verification or model call is implemented by this reader. Earlier verification reports retain their historical scope and test counts; they are not evidence of validation for this increment.

Official reference: https://code.claude.com/docs/en/sub-agents (read 2026-09-14). Available fields and model precedence can change with version.
