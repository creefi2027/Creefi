---
name: creefi-credit-ledger
description: Rules and code map for Creefi credits — V1 spend-on-send and V2 protected credits (reserve/consume/release/expire). Use before touching CreditWallet, CreditReservation, proposals send/accept/decline/withdraw/counteroffer, or the expiry job.
---
Code map: apps/api/src/services/creditLedger.ts (all wallet mutations), services/proposalLifecycle.ts (V2 transitions), jobs/expireProposals.ts, services/creditReconciliation.ts, models/CreditWallet.ts (`balance` = available, `reserved`), models/CreditReservation.ts (unique proposalId).

Invariants (tests must keep these true):
- available >= 0, reserved >= 0; wallet.reserved == count(CreditReservation status=reserved).
- balance == Σpurchase + Σgrant + Σrefund + Σrelease − Σspend − Σreserve; reserved == Σreserve − Σconsume − Σrelease.
- Each reservation settles exactly once (consumed | released); transitions guard on current status AND, for accept/counter, `expiresAt > $$NOW` (DB time).
- Wallet transactions are append-only: never $set/$pull an existing element.
- Send is idempotent per (brandId, Idempotency-Key): same payload → original result; different payload → 409.
- Release returns credits, never cash. Pricing is founder-owned — never edit CREDIT_PACKS or PricingConfig seeds.
Flag: FEATURE_PROTECTED_CREDITS (default false = V1 spend-on-send).
