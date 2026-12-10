# QA report — protected credits slice (A11/A13), 2026-12-10

Environment: macOS, Node 22.19.0, mongod 7.0 (private replica set :27027), API :4000, web :3300.
All data fictional (seed). No live provider calls.

## Executed
| Check | Command | Result |
|---|---|---|
| Full API suite (V1 defaults + V2 suite) | `cd apps/api && npx vitest run` | **13 files, 299 tests passed** (after review fixes) |
| V2 suite alone | `npx vitest run tests/protectedCredits.test.ts` | 34 passed (2 real bugs found and fixed during development: counteroffer 500 on circular serialisation; concurrent same-key sends answered DUPLICATE_PENDING instead of replay) |
| Payment retry regression (R07-G1) | `npx vitest run tests/payments.test.ts -t G1` | passes with fix; **fails with fix reverted** (verified) |
| Typecheck | `npm run typecheck` | exit 0 (api + web) |
| Web production build | `cd apps/web && npx next build` | exit 0 |
| Live end-to-end smoke | `node scripts/dev/smoke.mjs` | 34/34 (first run, reserve path); 33/33 after relaunch (free repeat path — expected) |
| Release preflight | `bash scripts/deploy/preflight.sh` | PASSED (secrets scan, build, typecheck, 299 tests, compile, web build, prod-env fail-fast) |
| Forged session cookie | GET /client/proposals with fake token | page renders error state, no data; no cookie → 307 to /login |
| Authenticated pages via web server | cookie-authenticated GET of /client/{dashboard,proposals,credits}, /creator/{dashboard,proposals,profile}, /admin | all 200, new UI content present |

## ACCEPTANCE coverage touched by this slice
| ID | Status | Evidence |
|---|---|---|
| T11 | PARTIAL | duplicate pending → 409 DUPLICATE_PENDING; idempotent replay. Block list not built |
| T13 | COVERED | `T13 reserve → consume / release` (7 tests) + smoke |
| T14 | COVERED | parallel sends on last credit; accept vs withdraw (5 rounds); accept vs expiry sweep |
| T15 | COVERED | replay, concurrent same key, changed payload 409, reconciliation zero mismatches (+ detects out-of-ledger edit) |
| T16 | NOT COVERED | credit lots / promo expiry not built (blocked on D05) |
| T17 | PARTIAL (pre-existing) | server price, signature checks in tests/payments.test.ts; capture check missing (B04) |
| T18 | PARTIAL | duplicate events + failed→retry (G1) covered; event-id idempotency missing (B02) |
| T20 | COVERED | structured counter required (placeholder → 400), deadline enforced in DB time before worker runs, counter connects, later no charge |
| T21 | PARTIAL (pre-existing + new) | chat open after counter; pending/declined denial in tests/threadGate.test.ts; no sockets yet |
| T22 | PARTIAL | auto-share off → no reveal on accept/counter; contact null in brand list |
| T26 | NOT COVERED | suspension → cancel pending not built (no suspension feature) |

## Not tested / limits
- No browser-driven (Playwright) UI tests; pages were verified by server-rendered HTML only. Forms (counteroffer,
  withdraw, send modal) were exercised through the API, not by clicking.
- Expiry worker timing tested via the sweep function; the 60 s interval itself was not observed over 72 h.
- Load/performance (T38) not run.

## Independent reviews
- Security reviewer: 1 HIGH (revoked fields resurrected on re-share — pre-existing V1 code) + lows/infos. All fixed
  except C03 (founder question). Regression tests added.
- Finance reviewer: 0 critical/high; 2 MEDIUM (stalled sweep, stranded reservations on rollback) + lows. Fixed
  except C01/C02 (need Connection model / moderation). Regression tests added.
