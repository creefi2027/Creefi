# ADR-0006 — A counteroffer keeps the credit locked; only acceptance consumes it

- **Status:** **Accepted** 2026-12-11 (founder Q3: "charge when accepts but the credit remains locked") · **Amends:** ADR-0002
- **Decision ref:** D02

## Context
ADR-0002 (as built 2026-12-10) consumed the reserved credit on either an accept or a structured counteroffer, and a
counter connected the thread immediately. The founder's rule is narrower: the credit is charged when the request is
**accepted**; until then it stays locked.

## Decision
- **Send** → 1 credit moves from `balance` to `reserved` (locked). Unchanged.
- **Creator accepts** → reservation consumed, chat unlocks. Unchanged.
- **Creator counters** → proposal becomes `countered`; the reservation **stays reserved**; chat stays locked. The
  proposal's deadline becomes the counter's `validUntil` (DB time).
- **Brand accepts the counter** → proposal `accepted`, reservation consumed, chat unlocks. Never auto-shares contact.
- **Brand declines the counter**, **withdraws**, or the counter **lapses** → reservation released, credit returns.
- Repeat requests stay blocked while a request is `sent` **or** `countered` (one open request per pair).

## Consequences
- New status `countered`; new brand routes `POST /api/proposals/:id/counter/accept|decline`.
- Expiry job sweeps `countered` proposals past `validUntil` as well as `sent` ones past `expiresAt`.
- Reconciliation invariant is unchanged (`reserved == Σreserve − Σconsume − Σrelease`).
- Tests: protectedCredits.test.ts counter cases rewritten; new cases for accept/decline/lapse of a counter.
