---
name: creefi-plan-slice
description: Plan and execute one Creefi vertical slice (backlog A00–A27) end to end — rules, model, API, UI, tests, docs. Use when starting any Creefi feature or backlog item.
---
1. Read docs/STATUS.md, then the backlog row in docs/BACKLOG.md and its ACCEPTANCE IDs.
2. Find the governing rule: repo CLAUDE.md (V1, binding) → docs/DECISIONS.md (adopted V2 decisions) → docs/MASTER_PLAN.md (proposed). If V1 and V2 disagree and no decision is recorded, the V2 behaviour goes behind a flag in apps/api/src/config/features.ts defaulting to V1.
3. Write a short plan (use the creefi-architect agent for anything multi-entity): state table, routes, roles, Zod schemas, indexes, tests by ACCEPTANCE ID, rollback.
4. Implement API first (creefi-backend-engineer rules), then UI (creefi-frontend-engineer rules). Shared Zod schemas/types go in packages/shared-types and must be rebuilt (`npm run build -w @creefi/shared-types`).
5. Test: `cd apps/api && npx vitest run`, `npm run typecheck`, `cd apps/web && npx next build`. Add denial and race tests.
6. Review: creefi-finance-reviewer for credits/money, creefi-security-reviewer for routes/serializers. Fix confirmed findings.
7. Close with the creefi-session-close skill.
