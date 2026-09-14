# Dual-platform offline adapter verification — 2026-09-14

## Result

Codex and Claude Code now have separate native configuration adapters selected by `--platform codex|claude`. Omitted selection preserves Codex. They share a settings document with independent assignments and maintain disjoint artifact ownership.

- `npm test`: **80 passed, 0 failed**, including all previous Codex tests.
- `npm run build`: passed.
- Latest built CLI: Claude init → Codex init → both offline doctors → Claude cleanup with a user-edited role → Codex doctor all passed in a temporary project. Codex artifact/fingerprint bytes and shared YAML remained unchanged during Claude cleanup. The edited Claude file remained unchanged.
- Unit/integration tests cover both installation/cleanup orders, legacy/Claude-only/coexisting YAML, Auto/Fixed declaration validation, malformed frontmatter, unknown fields, missing-model vs explicit-inherit semantics, symlinks/foreign ownership, dry-run, isolated global paths and unsupported runtime flags.
- Independent red and blue cross-review approved. The root reran full validation.

## Native Claude configuration check

Installed versions inspected: Codex 0.153.4, Claude Code 2.1.270. No model or Claude agent request was run.

The root generated real temporary `.claude/agents/*.md` files with the built CodeBaton CLI, then ran:

```text
claude --setting-sources "" plugin validate <temporary .claude/agents> --json --strict
```

The native CLI used an isolated temporary `CLAUDE_CONFIG_DIR`, not the user's real settings/auth directory. The normal files passed with exit code 0. A deliberately invalid agent in the **same directory** was detected by its exact file path and rejected with exit code 1 in strict mode (missing-description warning). Removing the invalid test file restored success. This positive/negative check establishes useful file validation, not actual role execution or effective model selection.

The validator's successful output contains `contents: []`; success alone was therefore not treated as evidence of reading files until the same-directory negative control worked. An unrelated container path that failed only because it lacked a plugin manifest was discarded as an invalid oracle.

## Delivered capability and limits

Claude: five child-role Markdown files, native Skill, project `CLAUDE.md` section, independent `.baton/fingerprints/claude.json`, offline doctor and conservative cleanup. Default `native` is Auto/inherit with no effort guess. Existing Codex `pro` behavior remains intact. No root/session/settings mutation or implicit Codex→Claude model/effort translation occurs.

This is **not** complete runtime stage-4 acceptance. Claude usage, session-log parsing and runtime Fixed/online verification are not implemented. Requests for those checks fail explicitly rather than using Codex evidence. Account access, model resolution/substitution, effort behavior and permission enforcement remain unverified. Third-party provider work is deferred per the user's new priority. No Git writes, remote operations, global installation or publishing occurred.

See [usage and configuration examples](dual-platform-guide.md) and [machine-readable evidence](dual-platform-evidence.json).
