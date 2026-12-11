#!/usr/bin/env bash
# Applies every migration to a throwaway database on a local Postgres and runs the rule tests.
# Usage: PGHOST=/tmp/pg PGPORT=54329 PGUSER=postgres scripts/test-db.sh
set -euo pipefail
cd "$(dirname "$0")/../supabase"
DB=${ORIN_TEST_DB:-orin_test}
psql -v ON_ERROR_STOP=1 -q -d postgres -c "drop database if exists $DB" -c "create database $DB"
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f tests/supabase_stub.sql
for f in migrations/*.sql; do
  psql -v ON_ERROR_STOP=1 -q -d "$DB" -f "$f"
done
psql -v ON_ERROR_STOP=1 -q -o /dev/null -d "$DB" -f tests/rules_test.sql
echo "All Orin database rule tests passed"
