# Prioritized implementation backlog

All items TODO unless evidence in STATUS says otherwise. P0 = pilot, P1 = post-pilot, P2 = scale. Dependencies are task IDs. Split into vertical PRs, not one giant commit.

| ID | Phase | Deliverable | Dependencies | Acceptance |
|---|---|---|---|---|
| A00 | 0 | Repo audit, versions, V1/V2 conflicts, scope ADRs | none | G01 |
| A01 | 0 | Product research, buyer/creator interviews, pricing pilot | A00 | G01 |
| A02 | 0 | Monorepo, Docker, CI, env schema, test fixtures | A00 | G02 |
| A03 | 0 | ERD, permissions, API spec, state machines, threat model | A00 | G01 G03 |
| A04 | 1 | Auth, sessions, role context, business org, admin MFA | A02 A03 | T01 T02 T03 |
| A05 | 1 | Creator onboarding, service/portfolio, publication and visibility | A04 | T04 T05 |
| A06 | 1 | Admin verification and audit, business verify | A04 A05 | T06 T07 |
| A07 | 1 | Social manual proof, adapter and metric provenance | A05 | T08 |
| A08 | 2 | Public profile, search/filter, role-safe DTO, SEO | A05 A06 | T05 T09 |
| A09 | 2 | Business shortlist, request wizard, eligibility/preview | A08 | T10 T11 |
| A10 | 2 | Free Link and existing relationship rules | A09 | T12 |
| A11 | 3 | Catalog, service-credit ledger, reserve/consume/release | A03 A09 | T13 T14 T15 T16 |
| A12 | 3 | Provider adapter, orders, verified webhook, reconcile, invoices | A11 | T17 T18 T19 |
| A13 | 3 | Creator inbox, structured counter, decline/expire/withdraw | A11 | T13 T14 T20 |
| A14 | 3 | Authorized chat, attachment scanning, contact grant/revoke | A13 | T21 T22 T23 |
| A15 | 3 | Versioned quote, mutual agreement, minimal project | A14 | T24 T25 |
| A16 | 3 | Admin finance, maker/checker, dispute and moderation | A12 A14 | T06 T19 T26 |
| A17 | 3 | Notification outbox, expiry worker, retries/health | A11 A13 | T27 |
| A18 | 3 | Privacy export/delete, retention, backup, pilot UAT | A04 A16 A17 | T28 T29 G04 |
| A19 | 4 | Campaigns/applications/qualified invite connection | A15 A18 | T30 |
| A20 | 4 | Project deliverables/approvals/external payments/reviews | A15 | T25 T31 |
| A21 | 4 | Media kit, calendar and basic creator analytics | A05 A20 | T32 |
| A22 | 5 | Team permissions, spend caps and business reporting | A18 | T03 T33 |
| A23 | 5 | Subscriptions/entitlements, credit lots and expiry | A12 A22 | T34 |
| A24 | 5 | Ranking config, analytics cohorts, experiments | A08 A19 | T09 T35 |
| A25 | 6 | Creator Pro and sponsored inventory (if approved) | A21 A23 | T36 |
| A26 | 6 | Load, accessibility, hardening, incident runbooks, legal gate | A18 | T37 T38 G05 |
| A27 | later | Multi-brand agencies, managers, optional escrow, mobile, AI | Separate ADR and evidence | New tests required |

## Status notes (2026-12-10)
- A00: report delivered (`docs/PHASE0_REPORT.md`); G01 pending founder review.
- Many items are partially implemented in V1 form — see PHASE0_REPORT §4 before starting any item.

## Status update (2026-12-10, session 2)
| ID | Status | Evidence / note |
|---|---|---|
| A00 | Done (pending founder review G01) | docs/PHASE0_REPORT.md, ADR-0001..0003 |
| A02 | Partial | Local stack scripted (docs/runbooks/local-dev.md); no git, no CI, no Docker |
| A11 | **Implemented behind `FEATURE_PROTECTED_CREDITS`** | reserve/consume/release/expire, idempotent send, reconciliation; tests/protectedCredits.test.ts (26) + smoke. Credit **lots** and promo expiry (T16) NOT built — blocked on D05 |
| A13 | Partial | Structured counteroffer, decline/withdraw/expiry release, DB-time deadline. Not built: cancellation on creator suspension (no suspension feature exists) |
| A17 | Partial | In-process expiry worker + `npm run expire-proposals -w @creefi/api`. No outbox/notifications |

## New items from R&D (2026-12-10) — see docs/research/
| ID | Phase | Item | Source | Severity |
|---|---|---|---|---|
| B01 | 3 | **Fixed:** payment retry after `payment.failed` granted 0 credits (G1) — regression test added | RND-R07 | was critical |
| B02 | 3 | Store `x-razorpay-event-id` (PaymentEvent, unique) for webhook idempotency beyond order status (G2) | RND-R07 | high before refunds |
| B03 | 3 | Handle `refund.*`, disputes, `order.paid`; currently a dashboard refund leaves credits (G3) | RND-R07 | high before live |
| B04 | 3 | `/payments/confirm` grants on signature alone — require auto-capture or check payment status (G4) | RND-R07 | high before live |
| B05 | 5 | Subscriptions are one-off orders; no renewal job / Razorpay Subscriptions (G5) | RND-R07 | medium |
| B06 | 3 | Verify webhook amount/currency against stored order; respond within 5 s | RND-R07 | low |
| B07 | 1 | Instagram adapter: token-exchange response shape, missing long-lived exchange/refresh, `account_type` check, deauthorize + data-deletion callbacks | RND-R04 | high before OAuth launch |
| B08 | 1 | YouTube: 30-day refresh-or-delete of stored API data (policy), token revocation on disconnect, hidden-subscriber fallback to manual proof, validate YOUTUBE_CLIENT_ID/SECRET in env.ts | RND-R05 | high before OAuth launch |
| B09 | 1 | Legal review: YouTube policy III.E.4.h "derived metrics" vs tier/engagement scoring | RND-R05 | needs counsel |
| B10 | 6 | Upgrade Next.js 14 (unsupported) → 16, React 19; pin Node 24 (`engines`, `.nvmrc`). Needs founder sign-off (V1 Rule 1 names Next 14) | RND-R14 | high |
| B11 | 3 | DPDP: breach workflow (72 h Board report), grievance officer ≤90 days, ≥1-year processing logs, 18+ gate. Main duties ~13 May 2027 | RND-R12 | before public launch; counsel |

## From independent reviews (2026-12-10)
Fixed this session: revoked contact fields resurrected on re-share (security, HIGH); proposal-existence probing via
403 vs 404; unvalidated ids in web server actions; status filter passthrough; `/features` explicit allowlist;
expiry sweep stalled by one bad row (finance, MEDIUM); reserved credits stranded after flag rollback (MEDIUM);
replay reported stale status; lapsed-unswept request blocked new sends; reconciliation false alarms; sweep index use;
V1 charge-on-send proposals now refuse withdraw (409).

Open:
| ID | Item | Severity |
|---|---|---|
| C01 | Connection model (ACTIVE/CLOSED/BLOCKED); free repeat requests should key on an ACTIVE connection so a creator can stop them (finance #5, MASTER_PLAN §2.2/8.1) | low now, required before launch |
| C02 | Release pending reservations on creator suspension (`cancelled`) — admin suspension now exists (2026-12-13), so this is live: a suspended creator's pending requests currently release only at the 72h deadline. Needs a finance review before building (finance #9, T26) | medium |
| C03 | ~~Contact scope~~ — **decided 2026-12-11:** grants are scoped to the brand–creator pair (ADR-0004) | done |
| C04 | ~~Suite flake under load~~ — **fixed 2026-12-11** (`73bd193`): test HTTP servers bind loopback through `serveLocal()` and close in teardown; emails randomised. 330/330 stable | done |
| C05 | Featured placement purchase (`POST /api/placements/feature`) still answers NotImplemented — needs a price row in PricingConfig, a PaymentOrder kind and a ranking hook | medium |
| C06 | Social connect works end to end only with real OAuth apps: Instagram app review for `instagram_business_basic`; YouTube needs `YOUTUBE_CLIENT_ID`/`YOUTUBE_CLIENT_SECRET` (currently 503 NotConfigured) | high before launch |
| C07 | Forgot-password: support now issues single-use 30-min links from the admin Accounts tab (2026-12-13). Self-serve still needs a transactional email provider to send the same link | low |
| C08 | Deals, reviews and dispute workspace have API but no portal UI (escrow is off at launch, Q4) | low until escrow ships |
| C09 | Thread list shows one row per accepted proposal; group by brand–creator pair once C01 (connections) exists | low |
