# Runbook — deploy Creefi (staging → production)

Status: **local deployment done and verified (2026-12-10). No remote deployment has been performed.**
The templates in `infra/` were written for a single Linux VPS (master plan §10/§19) and have not been executed.

## Gates (docs/ACCEPTANCE.md)
| Gate | Needed for | State |
|---|---|---|
| G01 founder-reviewed scope/ADRs | any shared environment | **open** — Q1–Q6 in PHASE0_REPORT §5 |
| G02 reproducible setup + CI | staging | partial — `scripts/deploy/preflight.sh` passes locally; no git/CI yet |
| G04 private beta | inviting real users | open — Razorpay sandbox webhooks, backup/restore drill, legal pages review |
| G05 live paid launch | real money | open — merchant activation, CA/legal sign-off, payment gaps B02–B04 |

## 1. Preflight (on any machine)
```bash
bash scripts/deploy/preflight.sh     # secrets scan, build, typecheck, 299 tests, compile, web build, env fail-fast
```
Do not run it in a checkout whose `.next` a live server is serving.

## 2. Staging (Razorpay TEST keys only)
1. Server: Ubuntu LTS, Node 24 (RND-R14), nginx, a `creefi` user. MongoDB Atlas 8.0 (replica set — transactions required).
2. Secrets: copy `infra/env.production.example` → `/etc/creefi/api.env` (chmod 600), `NODE_ENV=staging`, test keys.
3. Release: `git clone` (or rsync the preflighted tree) to `/srv/creefi/releases/<sha>`; `npm ci`;
   `npm run build:shared && npm run build:api && npm run build:web`; symlink `/srv/creefi/current`.
4. `systemctl enable --now creefi-api creefi-web`; install `infra/nginx/creefi.conf`; TLS.
5. Seed **only** staging: `ADMIN_SEED_EMAIL=... node -e` is refused in production by design; on staging run `npm run seed -w @creefi/api`.
6. Razorpay dashboard (test mode): webhook → `https://<staging>/api/payments/webhook`, events `payment.captured`, `payment.failed`.
7. Verify: `API_URL=https://<staging>/api WEB_URL=https://<staging> node scripts/dev/smoke.mjs`.
8. Cron: `*/5 * * * * cd /srv/creefi/current/apps/api && node dist/scripts/expireProposals.js` (the in-process worker also runs).

## 3. Production
Same as staging plus: Atlas backups + a tested restore (T29), monitoring/alerts (reconciliation exit code 2 = page),
`FEATURE_*` flags set only per recorded founder decisions, live Razorpay keys only after G05.

## Rollback
Point `/srv/creefi/current` at the previous release and restart both services. Schema changes in this release are
additive (new fields/collections), so rollback needs no data migration. If `FEATURE_PROTECTED_CREDITS` is turned off,
pending reserved requests can still be withdrawn and are still expired by the sweep (finance review #2).
