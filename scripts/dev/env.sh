# Source this to point the API at the dev replica set with V2 flags on.
# Overrides apps/api/.env (dotenv never overwrites variables already set).
export MONGODB_URI="mongodb://127.0.0.1:${CREEFI_DB_PORT:-27027}/creefi_dev?replicaSet=creefi-rs"
export PORT=4000
export NEXT_PUBLIC_API_URL="http://localhost:4000"
export CORS_ORIGINS="http://localhost:3300"
export ADMIN_SEED_EMAIL="admin@creefi.local"
# V2 behaviour (proposed; founder adoption pending — docs/DECISIONS.md)
export FEATURE_PROTECTED_CREDITS=true
export FEATURE_AUTO_SHARE=false
export FEATURE_ESCROW=false
export FEATURE_CREATOR_OUTREACH=false
export PROPOSAL_RESPONSE_WINDOW_HOURS=72
