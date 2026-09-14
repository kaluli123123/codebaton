# Public repository and eight-language release plan

## Objective
Publish CodeBaton to the public GitHub repository `kaluli123123/codebaton`, with an accurate English introduction, seven localized introductions, and eight-language CLI onboarding/common messages. npm publication is not part of this task.

## Scope and ownership
- Root: release orchestration, canonical README, roadmap, language documentation coordination, final tests, public-tree review, local Git initialization/commit and GitHub repository/push via gh.
- Blue: explicit typed CLI catalogs and per-call locale selection; CLI integration and i18n tests.
- Red: legal/provenance, release metadata, CI, packaging and publication privacy sanitation; code/doc cross-review.
- Documentation workers: separate nonoverlapping locale README sets; independent checks by root/red/blue.

## Decisions
- Locales: en, zh-CN, zh-TW, ja, ko, de, fr, es.
- `--lang` > `CODEBATON_LANG` > en. Invalid explicit language rejected; invalid ambient language falls back to English.
- Localized: README introductions, CLI help, common human summaries/refusals/confirmations and key capability warnings.
- Not localized: commands, paths, model IDs, config keys, machine JSON, detailed native/parser/filesystem errors and generated agent instructions.
- English repository description, commit messages, issue/PR templates and GitHub operations. Translations are repository content.
- Public metadata and test fixtures must not expose local usernames/paths, credentials, raw private task text or real session/response identifiers.
- Preserve documented Claude offline-only boundaries, Codex sandbox limitations, ownership safety and unknown-price handling.

## Sequence
- [x] Independent blue/red planning and root adjudication; user authorized repository creation and commit/push.
- [ ] Implement eight-language catalogs and seven localized README files.
- [ ] Add Apache-2.0 license/provenance, roadmap, contributing/security files, CI, metadata/prepack and exclusions.
- [ ] Pseudonymize fixtures and reports, preserve linkage/counting semantics, rescan public tree.
- [ ] Run all tests/build, verify locale catalogs/links, tarball contents and packed CLI outside checkout.
- [ ] Cross-review implementation, translated safety claims and publication tree; root resolves blockers.
- [ ] Create public repository, commit reviewed files and push; verify remote files and CI through gh.
- [ ] Record published URL, commit and current validation results. Update workspace PR ledger only if an actual PR is created.
