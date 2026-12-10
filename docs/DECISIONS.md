# Decision register — proposed, founder adoption pending

| ID | Decision | Status | Owner / evidence required |
|---|---|---|---|
| D01 | India-first Kolkata pilot; 18+; web PWA | Proposed | Founder confirms audience/age policy |
| D02 | Protected credit reserve on send; consume on qualified accept/counter; release on pending reject/expiry/withdraw | Proposed | Founder + finance approve wording, refunds and ledger |
| D03 | Free creator-owned Link inbound and repeat active connections; paid discovery intro | Proposed | Founder approves tradeoff; measure cannibalization |
| D04 | Proposed packs ₹299/5, ₹799/20, ₹1499/50, ₹2499/100; intro 3 credits | Hypothesis | Paid pilot; finance tax and expiry policy |
| D05 | Paid credits no initial expiry, promo 30 days, subscription cycle expiry | Proposed | Legal/CA review; catalog disclosure |
| D06 | Free verification; Pro separate from trust | Proposed | Founder + trust policy |
| D07 | Explicit contact consent all tiers, privacy modes | Proposed | Founder and privacy review |
| D08 | PostgreSQL/Prisma instead of V1 MongoDB | Proposed | Repo audit, ADR, no destructive migration |
| D09 | Stable supported Next.js + Express modular monolith | Proposed | Version/stack audit |
| D10 | Razorpay platform fees only; provider activation not confirmed | Pending evidence | Merchant account, sandbox, legal/CA |
| D11 | Manual social ownership fallback; OAuth only approved scopes | Proposed | Meta/Google PoC and review |
| D12 | Rule-based matching and modest exploration; no paid organic boost | Proposed | Ranking offline test and pilot |
| D13 | Paid plans, boosts and full campaign tools phased | Proposed | Founder approval at pilot gate |
| D14 | No creator fund custody/escrow in MVP | Proposed | Revisit only after regulatory/provider approval |
| D15 | Original logo/brand palette; accessible CTA adjustments | Proposed | Brand owner approves alternate assets if needed |
| D16 | Trademark/domain, DPDP, ASCI, terms, GST/credit/refund treatment | Open blocker for live launch | Qualified legal and CA review |
| D17 | Hosting and cost ceiling; staging/prod environments | Open | Founder approves quote and RPO/RTO |
| D18 | Support SLA, moderation policy and dispute authority | Open | Ops/legal policy and staffing |
| D19 | Web type: Inter for headings, UI and numbers (tabular figures); Space Grotesk kept for the wordmark only; IBM Plex Mono no longer rendered. CLAUDE.md §7 updated to match | **Approved by founder 2026-12-10** | Revert: restore `--font-heading`/`--font-numeric` in `apps/web/app/globals.css` and §7 |

Record material decisions as `docs/adr/NNNN-title.md`: context, options, tradeoffs, decision, status, date, approver, migration/rollback, tests and supersedes. Proposed is not approved. Do not mark externally verified based on a mock. Safe local preparation may proceed under explicitly recorded assumptions.

## Repository evidence and status (added 2026-12-10, Phase 0)
The kit assumed no codebase. A V1 build exists; see `docs/PHASE0_REPORT.md` §1–2. Status per decision:

| ID | Repo reality | Status | ADR |
|---|---|---|---|
| D02 | Charge-on-send implemented (`services/creditLedger.ts`) | Proposed; awaiting founder (Q3) | 0002 (draft) |
| D03 | Creator `ContactRequest` opens chat; no Link path | Proposed; awaiting founder (Q4) | — |
| D04 | Code packs 10/₹999, 50/₹3,999, 150/₹9,999; untouched | Founder-owned (Q6) | — |
| D06 | Verification charges no fee in code | Already aligned; founder to confirm | — |
| D07 | Nano/micro auto-share implemented | Proposed; awaiting founder (Q4) | — |
| D08 | MongoDB throughout, 264 tests | Recommend retain | 0001 (draft) |
| D09 | Next.js 14.2 | Open; version audit not yet done | — |
| D14 | Escrow implemented and reachable | Recommend flag off; awaiting founder (Q4) | — |
| New | No version control at repo root | Awaiting founder (Q5) | — |

## Update 2026-12-10 (session 2)
The founder instructed "complete the entire project and run it in localhost" without answering Q1–Q6.
Engineering response (ADR-0003): V2 rules are **implemented behind flags defaulting to V1**. Local dev runs V2.
No decision below is marked Approved by this; flipping a flag in staging/production still needs founder sign-off.

| ID | Implementation state | Flag |
|---|---|---|
| D02 | Built and tested (reserve/consume/release/expire, idempotency, reconciliation) | `FEATURE_PROTECTED_CREDITS` |
| D03 | Creator outreach can be switched off; campaigns/opt-in replacement not built | `FEATURE_CREATOR_OUTREACH` |
| D04 | **Unchanged** — prices are founder-owned | — |
| D07 | Auto-share kill switch (accept path, profile toggle, grant helper) | `FEATURE_AUTO_SHARE` |
| D08 | MongoDB retained (ADR-0001, proposed) | — |
| D09 | R14 research: Next 14 is unsupported → upgrade proposed (backlog B10), needs sign-off | — |
| D14 | Escrow creation can be switched off; existing deals still releasable | `FEATURE_ESCROW` |

## Founder decisions — 2026-12-11
Answers to PHASE0_REPORT §5. These are **Approved**; the code defaults now equal them.

| Q / ID | Founder answer | Recorded as | Effect |
|---|---|---|---|
| Q1 | "continue" | Adopt the V2 plan as the working spec, rule by rule via ADRs | `CLAUDE.md` updated where an ADR supersedes it |
| Q2 / D08 | "keep mongo db" | ADR-0001 **Accepted** | MongoDB stays; D08 (PostgreSQL) **rejected** |
| Q3 / D02 | "charge when accepts but the credit remains locked" | ADR-0002 **Accepted**, amended by ADR-0006 | Reserve on send; consume only on acceptance (incl. brand accepting a counter); release on decline/withdraw/expiry |
| Q4 / D07, D14 | "do what you recommend" | Auto-share **off**, escrow **off** at launch | `FEATURE_AUTO_SHARE=false`, `FEATURE_ESCROW=false` by default |
| Q5 | repo `GrindX-Technologies/creefi` | Git initialised at the monorepo root; stray `apps/web/.git` moved to `.backups/` | Baseline pushed to `main` |
| Q6 / D04 | "set prices as you like … super admin (the platform owner) can change it anytime live" | Seed catalogue below; live edits via Admin → Pricing (audited) | Public pricing page and checkout read the live config |
| B10 / D09 | "always use latest next js version" | ADR-0005 **Accepted** | Web on latest stable Next.js |
| C03 | "keep what's recommended" | ADR-0004 **Accepted** | Contact grants scoped to the brand–creator pair |
| D03 | not asked | Creator outreach stays on, but only toward brands that opt in (mutual opt-in) | `BrandProfile.openToCreatorOutreach` |

### Seed price catalogue (D04) — all prices + 18% GST, editable live
| Credit pack | Credits | Price | Per credit |
|---|---|---|---|
| Starter | 5 | ₹299 | ₹59.80 |
| Growth | 20 | ₹799 | ₹39.95 |
| Pro | 50 | ₹1,499 | ₹29.98 |
| Scale | 100 | ₹2,499 | ₹24.99 |

| Monthly plan | Credits / month | Price | Per credit |
|---|---|---|---|
| Starter | 25 | ₹899 | ₹35.96 |
| Growth | 75 | ₹1,999 | ₹26.65 |
| Scale | 200 | ₹4,499 | ₹22.50 |

Escrow convenience fee stays ₹99 (flat; escrow is off at launch). "Super admin" = the `admin` role, held only by the
platform owner (GrindX); every price edit is audited with the full before and after.

Still open (founder to clarify later): D01, D05 (credit expiry), D06, D10–D13, D15–D18, B09/B11 (counsel).
