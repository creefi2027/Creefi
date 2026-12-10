# ADR-0004 — Contact grants are scoped to the brand–creator pair

- **Status:** **Accepted** 2026-12-11 (founder, C03: "keep what's recommended … for architecture and business") · **Decision ref:** C03, security review #6
- **Supersedes:** the "(proposalId, creatorId) pair" wording of `CLAUDE.md` Rule 3.

## Context
`CLAUDE.md` Rule 3 said a reveal exists "for that exact (proposalId, creatorId) pair", while Section 2's own
example and Section 3's index look a reveal up by `(creatorId, brandId)`. The code resolves contact per pair: a granted
reveal shows on every thread between that brand and that creator. No data leaks either way; the documents disagreed.

## Options
1. **Per thread** (proposalId / contactRequestId). The creator re-shares for every new proposal from the same brand.
   A revoke on one thread leaves the brand holding the number from another, so "revoke" is not real revocation.
2. **Per brand–creator pair** (chosen). One grant per relationship; the thread that created it is recorded as its
   origin (`proposalId` or `contactRequestId`). Revoking it revokes it for that brand everywhere.

## Decision
Option 2. A creator decides *who* has their contact, not which ticket it was attached to. It matches how a creator
thinks ("this brand has my phone"), makes revoke mean what it says, and costs no new data path: the confidentiality
lookup stays the `(creatorId, brandId, status)` index. Other brands are unaffected — a grant never crosses brands.

## Consequences
- Every creator-facing serializer keeps resolving contact via `ContactReveal.findOne({creatorId, brandId, status:'granted'})`.
- `sharedFields` still decides *which* fields; a second share unions into the same grant (existing behaviour, tested).
- Tests: `tests/gate.test.ts` "keeps a grant on one thread from leaking into another brand's view"; `tests/confidentiality.test.ts`.
- Rollback: none needed; this records existing behaviour.
