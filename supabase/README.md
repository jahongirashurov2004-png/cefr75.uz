# Database (Supabase / PostgreSQL)

- `migrations/` — the database structure, applied in order. **Never edit an applied migration; add a new one.**
- `tests/00_supabase_shim.sql` — test-only imitation of Supabase auth, for running tests on plain PostgreSQL.
- `tests/01_rls_tests.sql` — security rule tests (25 checks).

Run the tests locally:

```bash
createdb cefr75_test
for f in supabase/tests/00_supabase_shim.sql supabase/migrations/*.sql; do psql -d cefr75_test -v ON_ERROR_STOP=1 -1 -f "$f"; done
psql -d cefr75_test -f supabase/tests/01_rls_tests.sql
```

Live project: `nhnxxvqcwesjytlkbxzb` (region eu-central-1, Frankfurt).
