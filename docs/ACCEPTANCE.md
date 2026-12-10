# Acceptance test catalog

Run on real local/staging DB with fake provider and separate sandbox integration where authorized. Fixtures are fictional. No test results are claimed by this package. Every row must have a reproducible test or documented manual checklist. Add test IDs to test names and CI reports.

| ID | Required observable outcome |
|---|---|
| T01 | Register, verify, login/logout, reset, revoke session; invalid/expired token denied; rate limit works. |
| T02 | Creator/business role switch does not grant admin; staff MFA enforced; unauthenticated admin inaccessible. |
| T03 | Org A cannot read/write/export Org B, guessed IDs, file or socket; role restrictions enforced. |
| T04 | Creator drafts profile/services and publishes after required checks; unavailable creator cannot receive new requests. |
| T05 | Public/protected/private modes expose only authorized DTO fields, SSR hydration, metadata and cache; pause/deletion removes discovery. |
| T06 | Verification queue scoped; rejection reason, appeal, evidence access, audit; operator cannot grant self unauthorized role. |
| T07 | Unverified business blocked from outbound request; verification status changes immediately. |
| T08 | Manual metric labeled; stale/unknown distinct; OAuth invalid callback, disconnect and token refresh failures handled; no tokens in response. |
| T09 | Exact platform/tier/language/category/budget filters, unknown/new creators can surface, sponsored separate, no private profile leak. |
| T10 | Structured request validates dates, money, content rights and permissions; preview not trusted. |
| T11 | Duplicate pending request rejected/replayed idempotently; no double charge; rate cap and block enforced. |
| T12 | Link entry token verified and scoped; forged/free flag rejected; repeat connection no second charge; free spam limits enforced. |
| T13 | Paid send reserves 1; accept/counter consumes exactly 1; decline/expiry/withdraw/cancel releases once; insufficient balance no proposal. |
| T14 | Parallel sends against last credit only one succeeds; accept vs expiry/withdraw race one terminal winner; no negative available/reserved. |
| T15 | Idempotency duplicate same payload returns original result; changed payload conflict; invariant reconciliation zero mismatches. |
| T16 | Lot selection deterministic; expiry during pending handled per policy; expired release cannot become spendable; append-only entries. |
| T17 | Server order price immutable; invalid signature, wrong currency/amount, browser-only success no credits; verified capture grants correct pack. |
| T18 | Duplicate/out-of-order provider events, retries, distinct event IDs for same payment grant once; worker outage recovery. |
| T19 | Refund/chargeback/credit note reconciliation; maker != checker; freeze affected lot and prevent spending during cash refund. |
| T20 | Counter requires actionable structured terms; after 72h reject even if scheduler delayed; valid counter opens thread, later changes no charge. |
| T21 | Pending/declined request chat denied; connected room allows authorized parties; block/logout revoke socket access; idempotent messages. |
| T22 | Contact grant explicit field scope; wrong org or member denied; revoke future retrieval; no payout details or PII in emails. |
| T23 | Unauthorized signed download denied; quarantined/malicious media not served; attachment size/type checks. |
| T24 | Both parties accept identical quote version; old/superseded version denied; one acceptance alone not confirmed; change requires amendment. |
| T25 | Project status transitions valid; creator/brand role scope; completion mutual or documented resolution, no automatic fake success. |
| T26 | Dispute access case-bound and audited; suspension releases pending credits; no direct arbitrary balance edits. |
| T27 | Outbox event commits with state change; retries deduped; expiry job catch-up; notification preferences and no PII leak. |
| T28 | Privacy export scoped and time-bound; deletion revokes sessions/social tokens, hides profile, preserves only legally required records. |
| T29 | Restore isolated backup successfully, measure RPO/RTO; documented rollback and no secrets in logs. |
| T30 | Open campaign publish/close; creator applies free; shortlist free; invite reserves, explicit qualified response consumes, no repeat charge. |
| T31 | Multi-deliverable approval/revision, immutable submissions, external payment self-report labeled; bilateral review eligibility. |
| T32 | Media kit respects visibility and rights, metrics dated; calendar timezone correct; creator analytics real authorized events. |
| T33 | Team role and spend cap enforced on backend under concurrency; membership revoke removes access; reports scoped. |
| T34 | Verified subscription renewal creates allotment once; cancel/expiry/failure entitlements correct; plan history immutable. |
| T35 | Analytics excludes fixtures, denominators documented; ranking version rollback and no paid trust influence. |
| T36 | Creator free access preserved; premium entitlements enforced; sponsored label visible; promo delivered impressions truthful. |
| T37 | Mobile/desktop, keyboard, focus, contrast, screen reader names, reduced motion, empty/loading/error/denied states verified. |
| T38 | Performance p95 measured with 10K fictional creators, 100K audit rows; no cross-tenant leak under load; queue lag monitored. |

## Gates
- G01: founder-reviewed scope/ADRs, exact credit policy, privacy and permission model; open issues recorded.
- G02: reproducible local setup, clean migrations, lint/typecheck/build and test CI.
- G03: threat model, DB uniqueness/invariants, API and role contracts reviewed.
- G04: private beta only after P0 T01–T29 relevant checks, UAT, no critical issues; sandbox provider evidence clearly distinguished from live.
- G05: live paid launch only after merchant approval, tax/legal/privacy/advertising terms reviewed, real authorized payment validation, reconciled ledger, restore/incident runbook, founder sign-off. Not fulfilled by this document.
