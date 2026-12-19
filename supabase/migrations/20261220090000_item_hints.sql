-- CEFR75.uz — Hints for practice questions: where to look or listen, never the answer.
-- Shown under a wrong question on attempts 1–2 of a practice set; mock exams never show them.
alter table public.items add column if not exists hint jsonb
  check (hint is null or (jsonb_typeof(hint) = 'object' and octet_length(hint::text) <= 4000));
-- Students may read hints (unlike explanations, which stay server-side until attempt 3).
grant select (hint) on public.items to authenticated;
