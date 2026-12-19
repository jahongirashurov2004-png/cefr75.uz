-- CEFR75.uz — Writing and Speaking practice centres (outside mock exams).
-- A practice submission groups a student's texts (Writing) or recordings (Speaking) for one task or
-- part of a set. The student sends it for marking; their teacher — or the platform admin for students
-- without a teacher — marks it, as in the mock marking queue.

create table if not exists public.practice_submissions (
  id               uuid primary key default gen_random_uuid(),
  student_id       uuid not null references public.profiles (id) on delete cascade,
  skill            text not null check (skill in ('writing', 'speaking')),
  writing_set_id   uuid references public.writing_sets (id) on delete cascade,
  speaking_set_id  uuid references public.speaking_sets (id) on delete cascade,
  parts            text[] not null,                  -- e.g. {1.1} or {1.1,1.2,2}
  status           text not null default 'draft' check (status in ('draft', 'submitted', 'marked')),
  created_at       timestamptz not null default now(),
  submitted_at     timestamptz,
  marked_by        uuid references public.profiles (id) on delete set null,
  marked_at        timestamptz,
  check ((skill = 'writing') = (writing_set_id is not null) and (skill = 'speaking') = (speaking_set_id is not null))
);
create index if not exists practice_submissions_student_idx on public.practice_submissions (student_id, created_at desc);
create index if not exists practice_submissions_queue_idx on public.practice_submissions (status, submitted_at) where status = 'submitted';

alter table public.writing_submissions add column if not exists practice_id uuid references public.practice_submissions (id) on delete cascade;
alter table public.speaking_recordings add column if not exists practice_id uuid references public.practice_submissions (id) on delete cascade;
alter table public.assessments add column if not exists practice_id uuid references public.practice_submissions (id) on delete cascade;
create index if not exists writing_submissions_practice_idx on public.writing_submissions (practice_id) where practice_id is not null;
create index if not exists speaking_recordings_practice_idx on public.speaking_recordings (practice_id) where practice_id is not null;
create index if not exists assessments_practice_idx on public.assessments (practice_id) where practice_id is not null;

-- One text per task and one recording per question in a practice submission (a re-take replaces it).
create unique index if not exists writing_submissions_practice_task on public.writing_submissions (practice_id, writing_task_id) where practice_id is not null;
create unique index if not exists speaking_recordings_practice_question on public.speaking_recordings (practice_id, speaking_task_id, question_index) where practice_id is not null;

alter table public.practice_submissions enable row level security;
-- Read: the student, their teachers, the admin. Writes: server only (it checks status and ownership).
create policy practice_sub_select on public.practice_submissions for select to authenticated
  using (app.can_view_student(student_id));
grant select on public.practice_submissions to authenticated;
grant select, insert, update, delete on public.practice_submissions to service_role;

-- Practice texts and recordings linked to a submission are written by the server only, so a student
-- cannot change a text after sending it. Tighten the original student policies accordingly.
drop policy if exists writing_sub_insert on public.writing_submissions;
create policy writing_sub_insert on public.writing_submissions for insert to authenticated
  with check (student_id = auth.uid() and status = 'draft' and attempt_id is null and practice_id is null);
drop policy if exists writing_sub_update on public.writing_submissions;
create policy writing_sub_update on public.writing_submissions for update to authenticated
  using (student_id = auth.uid() and status = 'draft' and attempt_id is null and practice_id is null)
  with check (student_id = auth.uid() and status in ('draft', 'submitted') and attempt_id is null and practice_id is null);
drop policy if exists recordings_insert on public.speaking_recordings;
create policy recordings_insert on public.speaking_recordings for insert to authenticated
  with check (student_id = auth.uid() and attempt_id is null and practice_id is null);

grant select (practice_id) on public.writing_submissions, public.speaking_recordings, public.assessments to authenticated;
