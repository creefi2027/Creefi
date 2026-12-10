# ADR-0001 — Database: retain MongoDB for the pilot

- **Status:** **Accepted** by founder 2026-12-11 (Q2: "keep MongoDB") · **Date:** 2026-12-10 · **Decision ref:** D08, conflict C1
- **Supersedes:** nothing. If rejected, V2's PostgreSQL proposal needs its own migration ADR.

## Context
V1 `CLAUDE.md` mandates MongoDB/Mongoose and forbids Postgres/Prisma. The V2 plan proposes PostgreSQL + Prisma
for relational and ledger integrity, but also says: "If code already uses Mongo, document tradeoffs and migration
plan; don't destroy data" and "Retain existing until ADR" (RESEARCH R09).

The repo already has 15 Mongoose models, transactional credit spend with a conditional guard, idempotent payment
fulfilment keyed on a unique `razorpayOrderId`, and 264 passing tests against an in-memory replica set.

## Options
1. **Retain MongoDB**, build V2 ledger semantics as append-only collections.
2. **Migrate to PostgreSQL + Prisma** now.
3. **Hybrid**: Postgres for finance only, Mongo for the rest.

## Tradeoffs
| | Retain Mongo | Migrate to Postgres | Hybrid |
|---|---|---|---|
| Time to next user value | Immediate | Weeks of rewrite, no new features | Weeks, plus two-DB ops |
| Ledger integrity | Transactions + unique indexes + schema validators + reconciliation job | FK, CHECK, SERIALIZABLE natively | Native for finance |
| Cross-entity atomicity | Single DB, single transaction | Single DB | **Lost** between stores |
| Risk to existing behaviour | None | High (all tests rewritten) | High |
| Reporting/joins | Aggregation pipelines | SQL | Split |

## Decision (proposed)
Option 1. Implement the V2 invariants in Mongo:
- `CreditEntry` append-only (no update/delete paths in code; unique `(sourceType, sourceRef, action)` idempotency index).
- Balances derived or cached with conditional `$inc` guards (`available >= n`) inside transactions, as today.
- Unique `proposalId` on `CreditReservation`; state transitions guarded on expected current state.
- A reconciliation job that recomputes balances from entries and alerts on any mismatch (acceptance T15).

## Revisit triggers
Any of: reconciliation finds a mismatch not explained by a code bug; finance reporting needs joins aggregation can't
serve within the performance budget; an auditor/CA requires a relational store.

## Rollback
Nothing changes by adopting this ADR, so nothing to roll back.

## Tests
Existing suite remains the regression baseline; A11 adds T13–T16 on Mongo.
