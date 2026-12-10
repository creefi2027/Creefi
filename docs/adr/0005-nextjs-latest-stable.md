# ADR-0005 — Track the latest stable Next.js

- **Status:** **Accepted** by founder 2026-12-11 (B10: "always use latest next js version") · **Decision ref:** D09, B10, RND-R14
- **Supersedes:** "Next.js 14" in `CLAUDE.md` Rule 1 and Section 4.

## Context
Next.js 14 is out of support (RND-R14). The founder asked to always run the latest Next.js.

## Decision
`apps/web` runs the latest **stable** Next.js major with the React version it requires (16.x / React 19 at the time of
writing). "Latest" means latest stable release, never canary. Upgrades land as their own commit with a green
`npm run typecheck`, `next build` and the smoke test. App Router stays; Express API, TypeScript strict, MongoDB and Zod
are unchanged.

## Consequences
- Next 15+ request APIs are async (`params`, `searchParams`, `cookies()`, `headers()` are awaited).
- `next lint` is removed in Next 16; linting runs through the ESLint CLI.
- Node ≥ 20.9 (repo runs 22.x).
