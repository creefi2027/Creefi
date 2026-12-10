#!/usr/bin/env bash
# Stops only Creefi's dev mongod (by its own pid file), never the system one.
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
PIDFILE="$ROOT/.devdata/mongo/mongod.pid"
[ -f "$PIDFILE" ] && kill "$(cat "$PIDFILE")" 2>/dev/null && rm -f "$PIDFILE" && echo "stopped"
