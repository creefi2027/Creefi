# Runbook — run Creefi locally

Fictional dev data only. Nothing here talks to live Razorpay, Instagram or YouTube.

## Ports (chosen to avoid other projects on this machine)
| Service | Port | Notes |
|---|---|---|
| Creefi MongoDB (replica set `creefi-rs`) | 27027 | private, data in `.devdata/mongo` |
| API | 4000 | `apps/api` |
| Web | 3300 | `apps/web` (3000 and 3100 are used by other apps) |
| System mongod | 27017 | **not used** — standalone, shared with other projects, no transactions |

## Start
```bash
# 1. database (idempotent)
bash scripts/dev/start-db.sh

# 2. seed (idempotent; creates brand/admin/4 creators, password: creefi-dev-password)
cd apps/api && source ../../scripts/dev/env.sh && npx tsx src/scripts/seed.ts

# 3. API (terminal 1)
cd apps/api && source ../../scripts/dev/env.sh && npx tsx watch src/server.ts

# 4. web (terminal 2)
cd apps/web && NEXT_PUBLIC_API_URL=http://localhost:4000 npx next dev -p 3300
#    or production mode: npx next build && npx next start -p 3300
```
`scripts/dev/env.sh` overrides `apps/api/.env` (dotenv never overwrites variables already set) and switches the
**V2 flags on**: protected credits, auto-share off, escrow off, creator outreach off. Remove a line to get V1.

## Accounts
| Role | Email |
|---|---|
| Brand (25 credits) | brand@creefi.local |
| Admin | admin@creefi.local |
| Creators | creator1@creefi.local … creator4@creefi.local |
Password for all: `creefi-dev-password`.

## Verify
```bash
node scripts/dev/smoke.mjs                       # ~34 end-to-end checks against the running stack
bash scripts/deploy/preflight.sh                 # full release gate (don't run while serving this .next)
cd apps/api && npx vitest run                    # unit + integration (in-memory replica set)
npm run typecheck                                # both apps
cd apps/api && source ../../scripts/dev/env.sh && npx tsx src/scripts/expireProposals.ts  # expiry sweep + reconciliation
```

## Stop
`bash scripts/dev/stop-db.sh` stops only Creefi's mongod (by its pid file). Stop API/web with Ctrl-C.

## Payments locally
Credit-pack checkout calls Razorpay **test** mode with the keys in `apps/api/.env`. Webhooks cannot reach
localhost without a tunnel; use the signed-confirm path or the test suite (`tests/payments.test.ts`).
