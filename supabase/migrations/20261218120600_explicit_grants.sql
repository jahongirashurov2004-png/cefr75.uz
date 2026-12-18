-- CEFR75.uz — Migration 7: explicit table privileges
-- Newer Supabase projects do not grant API roles access to new tables automatically.
-- We grant exactly what is needed; Row-Level Security (migration 4) decides WHICH rows.

-- Remove privileges no API user should ever have (TRUNCATE ignores RLS).
revoke truncate, references, trigger on all tables in schema public from anon, authenticated;

-- Logged-in users: normal data operations, filtered by RLS policies.
grant select, insert, update, delete on all tables in schema public to authenticated;

-- Server code (service_role bypasses RLS): full data access, used only on the server.
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

-- Anonymous visitors: only the active plans list (pricing page).
revoke all on all tables in schema public from anon;
grant select on public.plans to anon;

-- Same rules for tables created by future migrations.
alter default privileges in schema public revoke truncate, references, trigger on tables from anon, authenticated;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to service_role;
