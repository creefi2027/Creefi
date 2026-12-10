---
name: creefi-confidentiality
description: The Creefi contact-confidentiality rule and how to keep it true. Use before writing any query, serializer, route or page that touches CreatorProfile, ContactReveal, chat or creator search.
---
A brand-role caller never receives phone, email, exact handle or payout details unless a ContactReveal with status "granted" exists for that creator + that brand, and then only its sharedFields.
- Exclude gated fields at query level (`.select(...)` allowlist). Gated schema fields are `select: false`.
- Resolve contact only through services/contactVisibility.ts (resolveContactFor).
- Only creator-authenticated paths create grants (services/contactReveal.ts). Auto-share runs only when FEATURE_AUTO_SHARE is on and tier is nano/micro.
- Chat unlocked ≠ contact revealed. Thread gate: services/threadGate.ts only.
- Regression guard: tests/confidentiality.test.ts must cover every new creator-facing endpoint.
