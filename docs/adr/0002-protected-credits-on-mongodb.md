# ADR-0002 — Protected credits (reserve → consume / release)

- **Status:** **Accepted** by founder 2026-12-11 (Q3), amended by ADR-0006 (a counteroffer keeps the credit locked; only acceptance consumes it) · **Date:** 2026-12-10 · **Decision ref:** D02, conflict C2
- **Supersedes if accepted:** V1 `CLAUDE.md` Section 6.3 and PRD 6.3 ("charged on send, regardless of outcome").
- **Depends on:** ADR-0001.

## Context
V1 (built): one credit is deducted when a proposal is sent, whatever the creator does.
V2 (proposed): reserve one credit on send; consume it only on acceptance or a valid structured counteroffer within
72 h; release it on decline, expiry, brand withdrawal or creator suspension. Release returns credits, not cash.

Changing this changes the revenue event, so it is founder-owned. It also changes the PRD's premise that the toll is
"enforceable because it happens pre-contact" — under V2 it still happens pre-contact (consumption precedes chat
unlock), so enforceability holds.

## Design sketch (Mongo)
Collections: `CreditAccount` (per brand/org: `available`, `reserved`, `version`), `CreditLot` (source, units, expiry,
paymentOrderId), `CreditReservation` (unique `proposalId`, `lotId`, `status: reserved|consumed|released|expired`),
`CreditEntry` (append-only: `reserve|consume|release|grant|expire|adjust`, unique idempotency key).

| Transition | One transaction does |
|---|---|
| Send | `available -= 1, reserved += 1` guarded on `available >= 1`; insert reservation + `reserve` entry + proposal (`pending`, `expiresAt = now + 72h`) |
| Accept / valid counter | Guard proposal `status=pending AND expiresAt > now` → `connected`; reservation `reserved→consumed`; `reserved -= 1`; `consume` entry |
| Decline / withdraw / cancel | Guard `pending` → terminal; reservation `reserved→released`; `reserved -= 1, available += 1`; `release` entry |
| Expiry worker | Same as release, batch, guarded on `expiresAt <= now`; accept after deadline fails even if worker is late |

Existing V1 `CreditWallet.balance` and `transactions[]` would be migrated into a lot + opening `grant` entry per brand
(non-destructive; old documents retained read-only).

## Tests required
T13, T14 (parallel sends on last credit; accept vs expiry vs withdraw race → one terminal winner), T15 (idempotent
send replay; changed payload → 409), T16 (lot order), plus migration test on a seeded V1 wallet.

## Rollback
Feature flag `PROTECTED_CREDITS` (default off). With the flag off the V1 spend path stays live.
