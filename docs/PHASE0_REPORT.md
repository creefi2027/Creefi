# Creefi — Phase 0 report (backlog A00)

**Date:** 2026-12-10 · **Author:** Claude (lead engineer) · **Reviewer:** founder, pending
**Scope:** repository audit, V1→V2 conflict register, gap analysis, decisions needed, next slice.
Nothing below is a claim of production readiness, provider approval or legal compliance.

---

## 1. What was found

The V2 kit describes itself as "not a completed application" with "no codebase supplied". **That is not true of this
repository.** `/Volumes/GX-DEVS/Creefi` already contains a working V1 build that follows the V1 `CLAUDE.md`
(MongoDB, charge-on-send, tier auto-share) through roughly Sprint 7.

| Area | State in repo (evidence: file paths) |
|---|---|
| Monorepo | npm workspaces: `apps/api`, `apps/web`, `packages/shared-types` |
| API | Express + TypeScript strict + Mongoose 8 + Zod; 15 models; 9 routers, 42 routes (`apps/api/src`) |
| Web | Next.js 14.2 App Router, Tailwind 4, shadcn/Radix; public site, `/client`, `/creator`, `/admin`, `/chat` |
| Auth | JWT (bearer to API, httpOnly cookie in web `lib/session.ts`); RBAC brand/creator/admin |
| Credits | Atomic spend-on-send in one Mongo transaction with conditional `$gte` guard (`services/creditLedger.ts`) |
| Confidentiality | Query-level projection, `ContactReveal` with `sharedFields`, revoke; nano/micro auto-share |
| Chat | REST messages behind `services/threadGate.ts`; unlocks on accepted proposal **or** creator `ContactRequest` |
| Payments | Razorpay order creation, HMAC verify, idempotent `PaymentOrder` fulfilment, GST invoices, subscriptions, **escrow**, featured placement |
| Trust/admin | Verification queue (no fee charged in code), disputes, reviews, boost config, pricing config, audit log, credit ledger |
| Social | Provider adapters for Instagram/YouTube; scheduled tier refresh job |
| DPDP | `ConsentRecord` written at signup |
| Version control | **None at the monorepo root.** `apps/web/.git` is a stray `create-next-app` repo (1 commit, most files untracked) |

### Evidence executed this session (2026-12-10, local, Node 22.19.0, npm 10.9.3)

| Command | Result |
|---|---|
| `cd apps/api && npx vitest run` | **12 files, 264 tests passed**, 43 s (mongodb-memory-server replica set) |
| `cd apps/api && npx tsc --noEmit` | exit 0 |
| `cd apps/web && npx tsc --noEmit` | exit 0 |
| `cd apps/web && npx next build` | exit 0; build logs fetch errors from prerender attempts against an API that was not running (pages are dynamic; noisy, not failing) |
| `npm run typecheck` (root) | **was failing** — `@creefi/web` had no `typecheck` script. Fixed; now exit 0 |
| `apps/api/.env` classification (values not printed) | `NODE_ENV=development`, local MongoDB, Razorpay **test** key. No live credentials found |

No web UI tests, no E2E, no CI, no lint gate in CI, no OpenAPI spec exist.

---

## 2. Governing-document conflict (must be resolved first)

Two instruction sets now exist and contradict each other:

- **Binding today:** repo-root `CLAUDE.md` (V1 rulebook). It says *"If you find a conflict, stop and flag it rather than
  guessing which one wins."*
- **Proposed:** the V2 kit (`docs/MASTER_PLAN.md`, kit `CLAUDE.md` parked at `docs/kit/CLAUDE.V2-PROPOSED.md`). It labels
  every change "Proposed — founder adoption pending" and says "retain existing until ADR".

So: the V1 rules stay in force, and no V2 domain change is implemented, until the founder adopts decisions. The repo
`CLAUDE.md` was **not** overwritten.

### Conflict register

| # | Topic | V1 (built, binding) | V2 (proposed) | Code impact if V2 adopted | Decision |
|---|---|---|---|---|---|
| C1 | Database | MongoDB only; Postgres/Prisma forbidden (Rule 1, 5) | PostgreSQL + Prisma | Rewrite of all 15 models, services, 264 tests | D08 → ADR-0001 |
| C2 | Credit trigger | 1 credit deducted on send, regardless of outcome (PRD 6.3) | Reserve on send; consume on accept/valid counter; release on decline/expiry/withdraw (72 h) | New ledger (account/lot/reservation/entry), expiry worker, counteroffer flow | D02 → ADR-0002 |
| C3 | Credit pricing | 10/₹999, 50/₹3,999, 150/₹9,999 (`shared-types/src/pricing.ts`) | 5/₹299, 20/₹799, 50/₹1,499, 100/₹2,499 + 3 intro credits | Pricing config + catalog versioning | D04 (founder-owned; unchanged) |
| C4 | Contact auto-share | Opt-in auto-share on accept for nano/micro | No auto-reveal for any tier at launch | Remove auto-share branch, toggle, tests | D07 |
| C5 | Creator outreach | Creator `ContactRequest` unlocks chat (PRD 6.5b) | Mutual opt-in only; outreach via campaigns/invitations | Retire or reshape `ContactRequest` | D03/D07 |
| C6 | Escrow | Optional escrow built (`services/payments/escrow*.ts`) | Deferred until legal/provider review; no creator funds held | Feature-flag off or remove | D14 |
| C7 | Tenancy | User → BrandProfile (1:1) | Organizations, memberships, workspaces, team roles, spend caps | New identity/org layer | D-new |
| C8 | Admin roles | Single `admin` role | Scoped staff roles + MFA + maker/checker | Admin auth rework | D-new |
| C9 | Tiers | nano <10K … (no Emerging) | Emerging <1K, per-platform tiers, "unclassified" for unknown | Tier calc + UI | low risk |
| C10 | Ranking | Tier boost multiplier (nano 1.6× … mega 0.7×) | Relevance score, neutral priors, no tier multiplier | `boostRanker.ts` rewrite | D12 |
| C11 | Verification | PRD: paid Pro badge; **code: no fee charged** | Free verification | Already aligned in code | D06 (confirm) |
| C12 | Routes | `/client/*`, `/api/*` | `/business/*`, `/api/v1/*` | Route migration + redirects | low risk |
| C13 | Next.js version | 14 (Rule 1) | Supported LTS, verify policy | Framework upgrade | D09 |

---

## 3. Recommendations (founder to approve or overrule)

1. **Keep MongoDB (ADR-0001).** The V2 plan's own rule is "if code already uses Mongo, document tradeoffs and migration
   plan; don't destroy data". The existing code already uses multi-document transactions and conditional updates
   correctly, and 264 tests protect it. The protected-credit ledger can be built as append-only Mongo collections with
   unique indexes, transactions and a reconciliation job. A Postgres migration would cost weeks before any user-facing
   value. Revisit only if a measured trigger fires (see ADR-0001).
2. **Adopt V2 on business rules incrementally, on Mongo.** C2 (protected credits), C4 (no auto-share), C6 (escrow
   off) are the highest-value, lowest-regret changes. Each lands as its own vertical slice with an ADR and tests.
3. **Put the repo under version control before any domain change.** There is currently no way to review, diff or
   roll back. This needs a decision about `apps/web/.git` (see §5).
4. **Do not change prices** (C3) until the founder picks the pilot catalog.

---

## 4. Gap analysis against the V2 P0 scope (assuming recommendations 1–2)

| V2 backlog | Status in repo | Gap |
|---|---|---|
| A02 Monorepo/CI/env | Partial | No VCS, no CI, no Docker Compose, no lint gate; env fail-fast exists |
| A03 ERD/permissions/API spec/threat model | Partial (in V1 CLAUDE.md) | No OpenAPI, no written threat model, no V2 permission matrix |
| A04 Auth/orgs/admin MFA | Partial | Email verification, session revocation, password reset backend, orgs/memberships, admin MFA missing |
| A05 Creator onboarding/services/portfolio/visibility | Partial | Services/rate cards, portfolio upload, visibility modes, publish/pause missing |
| A06 Admin verification + business verification | Partial | Business verification, appeals, evidence viewer missing |
| A07 Manual social proof/provenance | Partial | Adapters exist; manual proof, metric source/freshness labels missing |
| A08 Public profile/search/SEO | Largely done (V1 shape) | Slugs, sitemap/noindex, visibility-aware DTOs |
| A09 Request wizard/eligibility | Partial | Structured brief (deliverables, compensation, rights), idempotency key, preview |
| A10 Free Link path | Missing | Signed entry token, quotas |
| A11 Protected credit ledger | **Different model built** | Reserve/consume/release, lots, append-only entries, expiry |
| A12 Payments/webhook/invoices | Largely done | Catalog versioning, refunds/credit notes, reconciliation run |
| A13 Inbox/counteroffer/expiry | Partial | Counteroffer, 72 h expiry, withdraw, cancellation on suspension |
| A14 Chat/attachments/contact grant | Partial | Sockets, attachments + scanning; grant exists |
| A15 Quotes/agreements | Missing | Versioned quotes, mutual acceptance |
| A16 Admin finance maker/checker | Missing | Adjustment requests with separate approver |
| A17 Outbox/notifications/expiry worker | Missing | Outbox, email adapter, expiry worker |
| A18 Privacy export/delete, backups | Partial | Consent stored; export/delete/retention jobs missing |

---

## 5. Decisions needed from the founder

| ID | Question | Recommended |
|---|---|---|
| Q1 | Adopt the V2 plan as the working spec, superseding V1 `CLAUDE.md` where an ADR says so? | Yes, rule by rule via ADRs |
| Q2 | Database (D08) | Keep MongoDB (ADR-0001) |
| Q3 | Credit trigger (D02) | Adopt protected credits on Mongo (ADR-0002) |
| Q4 | Auto-share (D07) and escrow (D14) | Turn both off at launch |
| Q5 | Version control: initialise git at the monorepo root; keep or discard the stray `apps/web/.git` (1 scaffold commit, no project history)? | Init at root; discard `apps/web/.git` |
| Q6 | Pilot price catalog (D04) | Founder decision; no recommendation |

## 6. Missing kit items

The kit README refers to `.claude/skills/creefi-*` playbooks and `.claude/agents/*` reviewers. **Neither was included in
the upload**, and the repo's `.claude/skills` holds only generic third-party skills (design, shadcn, caveman). Project
skills will be written once Q1–Q4 settle, because their content depends on those rules.

## 7. Next slice once decisions land

If Q2 and Q3 follow the recommendation: **A11 — protected credit ledger on MongoDB** (reserve on send, consume on
accept, release on decline/withdraw, 72 h expiry with DB-time check on accept, idempotency key on send), behind a
feature flag, with tests T13/T14/T15 plus the existing race test. Design sketch is in ADR-0002.

Until then, unblocked work is limited to hygiene that is valid under both rule sets (done this session: root
`typecheck` fix, root `.gitignore`).
