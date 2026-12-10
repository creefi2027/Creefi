# ADR-0003 — Ship V2 business rules behind flags that default to V1

- **Status:** Accepted for engineering 2026-12-10; **flag defaults switched to the adopted rules 2026-12-11** (old values remain rollback switches only) · **Date:** 2026-12-10
- **Does not decide:** D02, D03, D07, D14 themselves — those remain founder decisions.

## Context
The founder asked for the project to be completed and run locally without first answering Q1–Q6
(PHASE0_REPORT §5). The repo `CLAUDE.md` (V1) is binding and V2 changes are "proposed". Waiting blocks all
progress; silently switching rules would override founder-owned decisions (credit trigger = revenue event).

## Decision
Every V2 rule that contradicts V1 is implemented behind a flag in `apps/api/src/config/features.ts`:
| Flag | Default (V1) | Local dev (`scripts/dev/env.sh`) | Decision |
|---|---|---|---|
| `FEATURE_PROTECTED_CREDITS` | false | true | D02 / ADR-0002 |
| `FEATURE_AUTO_SHARE` | true | false | D07 |
| `FEATURE_ESCROW` | true | false | D14 |
| `FEATURE_CREATOR_OUTREACH` | true | false | D03 |
| `PROPOSAL_RESPONSE_WINDOW_HOURS` | 72 | 72 | V2 §2.3 |
Flags are read per call (tests can switch them), validated at boot (fail fast), and exposed read-only at
`GET /api/features` so the UI copy matches the server. The server stays the authority.

## Consequences
- Adopting a decision = flipping an env var per environment + recording it in DECISIONS.md; no code change.
- Both code paths must stay tested: the original 264-test suite runs with V1 defaults;
  `tests/protectedCredits.test.ts` runs with V2 flags.
- Pricing is untouched (D04 remains founder-owned).
