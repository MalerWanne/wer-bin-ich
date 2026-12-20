#!/usr/bin/env bash
# Startet ein Wegwerf-Postgres und prüft Schema und Regeln. Braucht PostgreSQL 15+ lokal.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BIN="$(dirname "$(ls /usr/lib/postgresql/*/bin/initdb | tail -1)")"
DIR="$(mktemp -d)"
chmod 755 "$DIR"
RUN=""
if [ "$(id -u)" = "0" ]; then chown postgres "$DIR"; RUN="runuser -u postgres --"; fi
cleanup() { $RUN "$BIN/pg_ctl" -D "$DIR/data" stop -m immediate >/dev/null 2>&1 || true; rm -rf "$DIR"; }
trap cleanup EXIT
$RUN "$BIN/initdb" -D "$DIR/data" -U postgres -A trust >/dev/null
$RUN "$BIN/pg_ctl" -D "$DIR/data" -o "-p 54329 -c listen_addresses='' -k $DIR" -l "$DIR/log" -w start >/dev/null
P="psql -q -v ON_ERROR_STOP=1 -h $DIR -p 54329 -U postgres"
for f in tests/stub_auth.sql migrations/0001_init.sql migrations/0002_seed.sql migrations/0001_init.sql migrations/0002_seed.sql tests/rules_test.sql; do
  $P -f "$ROOT/$f"
done
