# Initial public release verification

This report records local verification before the initial GitHub publication. GitHub Actions reports remote CI results separately.

## Scope

Eight-language README introductions and explicit CLI help/common-message catalogs for en, zh-CN, zh-TW, ja, ko, de, fr and es. Commands, model IDs, generated agent instructions, config keys, JSON/snapshot data and detailed technical diagnostics are not translated.

## Results

- `npm test`: **91 passed, 0 failed** on Node.js 24.19.0.
- `npm run build`: passed.
- `node scripts/verify-package.mjs`: passed. The 52-file archive installed outside the checkout; eight-language help, version, Codex initialization/doctor/cleanup preview and Claude initialization/doctor/cleanup preview passed.
- `npm pack --dry-run`: passed, including the prepack build lifecycle.
- README tests: all seven translations preserve the canonical executable code blocks and resolve local links.
- Locale tests: exact message keys and placeholders, explicit/environment/default selection, invalid locale/argument handling, default-negative confirmations, unchanged generated artifacts/ownership and unchanged JSON/snapshots.
- Pseudonymized metadata/token fixtures still match the reference script per thread/model/token count and response count (two threads, five responses, 162,227 tokens).
- Publication scan found no credential-shaped content or personal workstation paths in the reviewed publication files. This is a best-effort scan, not a guarantee that every possible secret format is detectable.

## Publication hygiene

Actual Apache-2.0 license and source/reference notices are included. Dependency licenses were checked against installed/locked metadata: smol-toml is BSD-3-Clause; yaml is ISC. Source fixtures use linked pseudonymous identifiers, a neutral nickname and placeholder working directories; quota reset details are removed. Raw private conversations and original full historical session logs are not published.

The public tarball allowlist includes runtime output, templates, legal/helpful contributor files and the seven localized introductions. It excludes test fixtures, raw JSONL, historical evidence data, source/dev files, node_modules and local state. npm publication was not performed.

## Capability boundaries

Claude support remains an offline adapter. Native directory checks are not model executions, and no real Claude role/model/effort/usage verification is claimed. The historical six-role Codex experiment remains an earlier local result; only the two derived anonymized fixtures are shipped in the source tree. No new paid model calls were needed for this release.

Independent implementation and red/blue review covered the CLI, locale catalogs, documentation, packaging, privacy and safety claims. CI tests Node.js 22.18.0 and Node.js 24 with read-only repository permissions.
