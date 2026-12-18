#!/usr/bin/env bash
# Runs all migrations + security tests on a throwaway local PostgreSQL database.
# Requires: psql, and PGHOST/PGPORT/PGUSER pointing at a server where you may create databases.
set -euo pipefail
DB="cefr75_test_$$"
cd "$(dirname "$0")/../.."
createdb "$DB"
trap 'dropdb --if-exists "$DB"' EXIT
for f in supabase/tests/00_supabase_shim.sql supabase/migrations/*.sql; do
  psql -q -v ON_ERROR_STOP=1 -1 -d "$DB" -f "$f" >/dev/null
done
out=$(psql -v ON_ERROR_STOP=1 -d "$DB" -f supabase/tests/01_rls_tests.sql 2>&1)
echo "$out" | grep -E "PASS|FAIL" | sed 's/.*NOTICE:  //'
echo "$out" | grep -q "ALL SECURITY TESTS PASSED" || { echo "SECURITY TESTS FAILED"; echo "$out" | tail -20; exit 1; }
echo "✔ $(echo "$out" | grep -c 'PASS:') security checks passed"
