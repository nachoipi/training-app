#!/usr/bin/env bash
# Recreates the LOCAL test database used by `npm run dev:test`:
# schema.sql (drops every table!) + seed.sql + seed.test.sql.
# Run from backend/: npm run db:test:reset
#
# Safety: the target is fixed to a local Postgres and never read from
# DATABASE_URL, so this can't wipe Supabase. TEST_DB_URL may override it, but
# only with a localhost / 127.0.0.1 host.
set -euo pipefail

DIR="$(cd "$(dirname "$0")" && pwd)"
URL="${TEST_DB_URL:-postgres://localhost:5432/fitcore_test}"

case "$URL" in
  postgres://localhost[:/]*|postgresql://localhost[:/]*|postgres://127.0.0.1[:/]*|postgresql://127.0.0.1[:/]*|postgres://*@localhost[:/]*|postgresql://*@localhost[:/]*|postgres://*@127.0.0.1[:/]*|postgresql://*@127.0.0.1[:/]*) ;;
  *) echo "Refusing to reset a non-local database: $URL" >&2; exit 1 ;;
esac

DB_NAME="${URL##*/}"; DB_NAME="${DB_NAME%%\?*}"
ADMIN_URL="${URL%/*}/postgres"

if ! psql "$ADMIN_URL" -Atqc "SELECT 1 FROM pg_database WHERE datname = '$DB_NAME'" | grep -q 1; then
  echo "Creating database $DB_NAME"
  psql "$ADMIN_URL" -qc "CREATE DATABASE \"$DB_NAME\""
fi

echo "Resetting $DB_NAME (schema + seed + seed.test)"
PGOPTIONS="-c client_min_messages=warning" psql "$URL" -q -v ON_ERROR_STOP=1 \
  -f "$DIR/schema.sql" -f "$DIR/seed.sql" -f "$DIR/seed.test.sql"
# Optional real exercise catalog copied from Supabase (gitignored). Create it with:
#   pg_dump "$SUPABASE_URL" --data-only --table=public.exercises --no-owner -f database/local/exercises.sql
if [ -f "$DIR/local/exercises.sql" ]; then
  echo "Loading exercises from database/local/exercises.sql"
  PGOPTIONS="-c client_min_messages=warning" psql "$URL" -q -v ON_ERROR_STOP=1 -f "$DIR/local/exercises.sql"
fi
echo "Done. Start the API with: npm run dev:test"
