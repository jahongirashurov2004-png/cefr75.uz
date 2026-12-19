-- CEFR75.uz — Stage 6: Writing and Speaking in mock exams, marked by teachers (or the platform admin).
--
-- Exam work is written ONLY by server code (service role), which checks the timer and the attempt:
-- the existing policies already stop students from inserting or editing rows that carry an attempt_id.

-- One text per task per attempt, one recording per question per attempt.
create unique index if not exists writing_submissions_attempt_task
  on public.writing_submissions (attempt_id, writing_task_id) where attempt_id is not null;
create unique index if not exists speaking_recordings_attempt_question
  on public.speaking_recordings (attempt_id, speaking_task_id, question_index) where attempt_id is not null;

-- At most one FINAL mark per speaking part of an attempt (writing already has its own rule).
create unique index if not exists assessments_one_final_speaking
  on public.assessments (attempt_id, speaking_task_id) where is_final and speaking_task_id is not null;
create index if not exists assessments_attempt_idx on public.assessments (attempt_id);
create index if not exists writing_submissions_attempt_idx on public.writing_submissions (attempt_id);
create index if not exists speaking_recordings_attempt_idx on public.speaking_recordings (attempt_id);

-- Who marked the exam and when (shown to the student).
alter table public.exam_results add column if not exists marked_by uuid references public.profiles (id) on delete set null;
alter table public.exam_results add column if not exists marked_at timestamptz;
grant select (marked_by, marked_at) on public.exam_results to authenticated;

-- Private bucket for speaking recordings. No storage policies: the browser uploads with a one-time
-- signed URL from the server, and markers listen through short-lived signed URLs.
do $$
begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('recordings', 'recordings', false, 10485760,
            array['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/wav', 'audio/x-m4a', 'audio/aac'])
    on conflict (id) do nothing;
  end if;
end $$;
