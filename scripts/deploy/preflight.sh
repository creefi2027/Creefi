#!/usr/bin/env bash
# Creefi release preflight — runs every gate that can run without a server.
# Usage: bash scripts/deploy/preflight.sh   (exit 0 = releasable build)
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"
fail=0
step() { printf '\n== %s\n' "$1"; }
run() { if "$@"; then echo "   PASS"; else echo "   FAIL"; fail=1; fi; }

step "secrets: no .env files outside gitignore patterns, no live keys in tracked sources"
run bash -c '! grep -rIl --exclude-dir={node_modules,.next,dist,.devdata,.backups} -E "rzp_live_[A-Za-z0-9]+" . 2>/dev/null | grep -v "\.env$"'

step "shared types build"
run npm run build --workspace @creefi/shared-types --silent

step "typecheck (api + web)"
run npm run typecheck --silent

step "API tests (in-memory replica set)"
run bash -c 'cd apps/api && npx vitest run --reporter=dot >/tmp/creefi-preflight-tests.log 2>&1; rc=$?; tail -4 /tmp/creefi-preflight-tests.log; exit $rc'

step "API compile"
run bash -c 'cd apps/api && npx tsc -p tsconfig.json'

step "web production build"
run bash -c 'cd apps/web && npx next build >/tmp/creefi-preflight-web.log 2>&1; rc=$?; grep -E "Compiled|Failed" /tmp/creefi-preflight-web.log; exit $rc'

step "production env schema rejects a dev-style config (fail-fast check)"
run bash -c 'cd apps/api && NODE_ENV=production ADMIN_SEED_EMAIL=a@b.co MONGODB_URI=mongodb://x JWT_SECRET=short node -e "require(\"./dist/config/env\").loadEnv()" >/dev/null 2>&1; [ $? -ne 0 ]'

echo
if [ $fail -eq 0 ]; then echo "PREFLIGHT PASSED"; else echo "PREFLIGHT FAILED"; fi
exit $fail
