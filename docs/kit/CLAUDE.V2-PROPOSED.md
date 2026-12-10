# Creefi engineering operating instructions

Creefi is a GrindX Labs product: a creator professional hub and direct collaboration marketplace. Read `docs/MASTER_PLAN.md` (proposed V2 baseline), `docs/DECISIONS.md`, `docs/STATUS.md`, `docs/BACKLOG.md`, `docs/ACCEPTANCE.md` and relevant skill before changing code. `source/` contains original V1 requirements and visual identity; retain them as reference, do not overwrite. Resolve conflicts explicitly. The plan is not evidence that anything is implemented. Inspect repository and Git state first; preserve user changes. No destructive reset, production write, spending, external publication, live payment, provider credential creation or legal claim without explicit authorization.

## Non-negotiable domain rules
- Creator listing, request reception, applications and basic creator-owned Link inbound are free. No mandatory deal commission; launch only collects Creefi platform fees. No creator cash wallet/payout/escrow in MVP.
- Paid discovery introductions reserve one service credit; consume once on creator acceptance or valid structured counteroffer before 72h deadline. Release once on pending decline, expiry, withdrawal or pre-response cancellation. Return is credits, not cash. Reuse existing connection; quote revisions do not charge. Use integer paise, separate credit units, atomic transactions, append-only ledger, idempotent fulfillment, verified capture, server-side cost and scoped entitlements.
- Contact details private by default; explicit creator grant to authorized participants only. No auto reveal, no payout details, no public/private DTO leakage. Mutual consent before chat, exact agreement version independently confirmed by both parties. No fake deal or payment completion.
- Deny by default: authorize every API, object, worker, export, socket and file access, derive organization/creator ownership from verified session. Admin MFA and scoped privileges; maker/checker for sensitive credit adjustments. Do not log secrets or sensitive data.
- Real provider access is not assumed. Use consented APIs and labeled manual proof; no prohibited scraping or fabricated analytics. Keep API review, legal/CA and live credentials as explicit gates.
- Use original brand colors #012AA6 #005BD6 #01CFF0, Space Grotesk/Inter/IBM Plex Mono; original mark, accessible contrast, responsive UI. Never render fake metrics as real.

## Session workflow
1. Inspect repo, current branch/diff, docs/STATUS.md and backlog. Select highest unblocked vertical slice; use `/creefi-plan-slice` if needed.
2. Read relevant skill(s); research uncertain API capabilities with primary sources and record evidence. Write ADR for material change. Scope plan, data permissions, states, tests and rollback. Do not change founder-owned pricing without approval.
3. Implement end-to-end, including DB, authorization, API, UI, worker and error paths as applicable. Keep feature flags default off until ready. Prefer small commits; do not modify unrelated files.
4. Run relevant checks and tests; if blocked, state why. Tests must cover denied access and concurrency for sensitive flows. Do not claim deployment, API approval or test pass without evidence.
5. Update `docs/STATUS.md`, decisions/backlog, research/ADRs and acceptance references. Summarize changed files, test commands/results, limitations and next task. Keep no secrets in docs.

## Technical defaults
Modular monolith, Next.js supported LTS, TypeScript strict, Express, PostgreSQL + Prisma, Redis/BullMQ, Socket.IO and private object storage. Verify versions and existing stack in Phase 0; any migration from MongoDB requires ADR. Use shared contracts, explicit DTOs, SQL constraints, documented migrations, tests with real DB. Prefer stable dependencies. See plan for phase gates. No speculative microservices, native apps, escrow or full social feed. Test/staging only by default.

## Skills and agents
Skills live under `.claude/skills/<name>/SKILL.md` and can be invoked by name. Agents under `.claude/agents/` are task-focused; their output needs review. No unrestricted tool permissions or automatic production hooks provided. Keep skills concise, update after validated changes, evaluate against representative examples; never let skill notes override these domain rules or approved decisions. Use reviewer agents for finance/security before merge. Keep source of truth in Git, not transient chat.
