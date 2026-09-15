# Contributing

Use English for code comments, issues, pull requests, and commit messages. Translated documentation and CLI messages are welcome in the supported locale catalogs.

## Development

Requires Node.js 22.18 or newer. Node.js 24 is recommended.

```bash
npm ci
npm test
npm run build
npm pack --dry-run
```

`npm test` starts a test-only child runner with an isolated temporary home, Codex home, English default, and no ambient Claude configuration override. CLI fixtures use the same isolation policy and may explicitly override it for environment-specific tests. Native probes are disabled by default unless a fixture supplies a fake executable. The parent environment is not changed.

Run a focused isolated suite with `npm test -- test/usage-discovery.test.ts`. Bare `node --test` bypasses the whole-suite launcher and does not isolate direct API tests from the ambient environment.

Keep changes scoped. Add regression tests and explain the behavior, verification results, and limits. Preserve machine-readable output, commands, configuration keys, and generated agent instructions in English. Keep translations aligned with the English source.

Never include credentials, real session identifiers, private paths, conversation logs, or account data in reports or tests. Use synthetic or sanitized fixtures. Do not make model calls in tests. Test generated files in disposable projects, not your real global configuration.

Before submitting, check both Codex and Claude initialization, offline doctor, and conservative cleanup where relevant. Configuration validation is not runtime model or permission proof. Follow [SECURITY.md](SECURITY.md) for sensitive findings.
