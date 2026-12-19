-- CEFR75.uz — Migration 10: mock exams
-- Sets used in a mock exam can be kept out of the practice lists, so the mock stays fresh.
alter table public.item_groups add column if not exists purpose text not null default 'practice'
  check (purpose in ('practice', 'mock'));
grant select (purpose) on public.item_groups to authenticated;   -- column-level grants (migration 8)
create index if not exists exam_attempts_form_idx on public.exam_attempts (form_id);
