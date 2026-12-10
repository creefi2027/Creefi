#!/usr/bin/env bash
# Creefi dev database: a private single-node replica set on :27027.
# Transactions (every credit movement) need a replica set; the shared system
# mongod on :27017 is standalone and belongs to other projects, so it is not used.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
DBPATH="$ROOT/.devdata/mongo"
PORT="${CREEFI_DB_PORT:-27027}"
MONGOD="$(command -v mongod || echo /opt/homebrew/opt/mongodb-community/bin/mongod)"
mkdir -p "$DBPATH"

if ! nc -z 127.0.0.1 "$PORT" 2>/dev/null; then
  # --fork is unsupported on macOS; detach with nohup and wait for the port.
  nohup "$MONGOD" --replSet creefi-rs --port "$PORT" --bind_ip 127.0.0.1 \
    --dbpath "$DBPATH" --logpath "$DBPATH/mongod.log" >/dev/null 2>&1 &
  echo $! > "$DBPATH/mongod.pid"
  for _ in $(seq 1 60); do nc -z 127.0.0.1 "$PORT" 2>/dev/null && break; sleep 0.5; done
  echo "mongod started on :$PORT (pid $(cat "$DBPATH/mongod.pid"))"
fi

# Initiate the replica set once (idempotent).
node -e "
const { MongoClient } = require('mongodb');
(async () => {
  const c = await MongoClient.connect('mongodb://127.0.0.1:$PORT/?directConnection=true');
  const admin = c.db('admin');
  try { await admin.command({ replSetGetStatus: 1 }); console.log('replica set ready'); }
  catch (e) {
    await admin.command({ replSetInitiate: { _id: 'creefi-rs', members: [{ _id: 0, host: '127.0.0.1:$PORT' }] } });
    for (let i = 0; i < 30; i++) {
      const s = await admin.command({ replSetGetStatus: 1 }).catch(() => null);
      if (s && s.members.some(m => m.stateStr === 'PRIMARY')) break;
      await new Promise(r => setTimeout(r, 500));
    }
    console.log('replica set initiated');
  }
  await c.close();
})().catch(e => { console.error(e.message); process.exit(1); });
"
