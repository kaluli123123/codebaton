# Phase 2 Verification — 2026-09-14

## Delivered

- `doctor`: actual TOML and ownership-baseline checks; explicit model/sandbox uncertainty.
- `doctor --fixed`: current declarations vs observed thread evidence, baseline drift rejection, missing-role coverage, context-switch detection.
- `doctor --online`: bounded optional effective-model probe. Mocked success, mismatch, missing executable, and malformed output are tested. No fresh real online probe was performed during takeover.
- `usage`: streaming records, per-thread/model totals, duplicate/ownership safeguards, account-scoped quota windows, optional local prices, safe snapshots.
- `clean`: allowlisted unchanged-owned-content removal, exact shared-block removal, symlink and stale-preview guards.
- Installer safety improvements and truthful sandbox labeling.

## Verification

Environment: Node.js 24.19.0, TypeScript 5.9.3, macOS.

| Check | Result |
|---|---|
| `npm test` | 55 passed, 0 failed |
| `npm run build` | passed |
| Built `dist/cli/main.js` | init, doctor, fixed, usage JSON, preview, edit rejection and conservative cleanup passed in a fresh temporary project |
| Sanitized two-thread fixture parity | exact per-thread/model tokens and responses; 162,227 tokens, 5 responses |
| Historical real six-thread parity | exact per-thread/model tokens and responses; 1,897,490 tokens, 54 responses |

Historical Codex version: 0.153.4. Real session root: `<private-session-id>`. The original local logs were read without modifying them. The reference was `codex-astra-luna-orchestrator/scripts/token_usage.py --date 2026-09-14 --root <private-root-prefix> --format json`. CodeBaton's native Node report was compared mechanically against all six reference threads. No raw conversation content is copied into this report.

| Role | Responses | Total tokens |
|---|---:|---:|
| root | 27 | 844,443 |
| explorer | 6 | 231,049 |
| researcher | 4 | 166,403 |
| worker | 7 | 273,990 |
| tester | 6 | 230,332 |
| reviewer | 4 | 151,273 |

The sample price calculation was corrected to `(29,952 × 2 + 58,496 × 0.5 + 185 × 10) / 1,000,000 = 0.091002 USD`. This is a test price, not a claim about actual model pricing.

## Review and limits

Independent red/blue planning, separate implementation ownership, root verification, and cross-review were used. Safety and incorrect-evidence findings were addressed with regression tests. No Git writes, remote repository operations, global installation, or publishing occurred.

- The historical logs demonstrate parser compatibility, not a newly executed model task.
- Current fingerprints are not bound to historical runs. Partial role coverage is not full-matrix proof; server routing stays unverified.
- Role-level sandbox enforcement, model enumeration, third-party providers, plus/routine profiles, full configuration layering and interactive diff merging remain outside this completed slice.
- Native guardian auto-review threads are excluded from usage totals. Fixed may conservatively fail for an unconfigured guardian role rather than claim it was pinned.
- Filesystem guards mitigate ordinary stale previews and links; they are not a sandbox against hostile concurrent ancestor renames. Multi-file installation has no transactional rollback.
- Malformed/partial records produce warnings; response/cumulative mismatches do not silently substitute or double-count counters. Unknown prices remain unpriced.

See `phase-2-evidence.json` for compact machine-readable totals.
