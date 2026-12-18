-- CEFR75.uz — Migration 3: exams, assessment, progress, engagement, business and control

create type public.attempt_mode   as enum ('exam', 'practice');
create type public.attempt_status as enum ('in_progress', 'submitted', 'expired', 'marked');
create type public.assessor_type  as enum ('teacher', 'ai');

-- ---------- Exam structure ----------
-- The official format stored as data (B7 / B14.3), editable by a platform admin.
create table public.exam_blueprints (
  id          uuid primary key default gen_random_uuid(),
  code        text not null,
  version     integer not null default 1,
  name        text not null,
  definition  jsonb not null,     -- sections, parts, item counts, time limits, play counts
  is_active   boolean not null default false,
  created_at  timestamptz not null default now(),
  unique (code, version)
);

create table public.exam_forms (
  id               uuid primary key default gen_random_uuid(),
  blueprint_id     uuid not null references public.exam_blueprints (id),
  title            text not null,
  scope            text not null check (scope in ('full', 'listening', 'reading', 'writing', 'speaking')),
  composition      jsonb not null,  -- {"L1": group_id, ..., "writing_set_id": ..., "speaking_set_id": ...}
  is_randomised    boolean not null default false,
  status           public.content_status not null default 'draft',
  created_by       uuid references public.profiles (id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create trigger exam_forms_updated_at before update on public.exam_forms
  for each row execute function app.set_updated_at();

create table public.exam_attempts (
  id                 uuid primary key default gen_random_uuid(),
  student_id         uuid not null references public.profiles (id) on delete cascade,
  form_id            uuid not null references public.exam_forms (id),
  mode               public.attempt_mode not null,
  status             public.attempt_status not null default 'in_progress',
  section_deadlines  jsonb not null default '{}'::jsonb,  -- server-authoritative timers (B6.4)
  current_section    text,
  started_at         timestamptz not null default now(),
  submitted_at       timestamptz
);
create index on public.exam_attempts (student_id, started_at desc);

create table public.attempt_responses (
  id            uuid primary key default gen_random_uuid(),
  attempt_id    uuid not null references public.exam_attempts (id) on delete cascade,
  item_id       uuid not null references public.items (id),
  answer        text,
  autosaved_at  timestamptz not null default now(),
  is_correct    boolean,
  score         numeric(4, 2),
  unique (attempt_id, item_id)
);

create table public.audio_play_log (
  id           uuid primary key default gen_random_uuid(),
  attempt_id   uuid not null references public.exam_attempts (id) on delete cascade,
  group_id     uuid not null references public.item_groups (id),
  play_number  smallint not null,
  started_at   timestamptz not null default now(),
  unique (attempt_id, group_id, play_number)
);

-- ---------- Assignments (needed before submissions reference them) ----------
create table public.assignments (
  id            uuid primary key default gen_random_uuid(),
  teacher_id    uuid not null references public.profiles (id) on delete cascade,
  group_id      uuid not null references public.groups (id) on delete cascade,
  title         text not null,
  instructions  text,
  content_ref   jsonb not null default '{}'::jsonb,  -- {"kind":"exercise|writing_set|speaking_set|exam_form","id":"..."}
  due_at        timestamptz,
  created_at    timestamptz not null default now()
);
create index on public.assignments (group_id);

create table public.assignment_submissions (
  id                  uuid primary key default gen_random_uuid(),
  assignment_id       uuid not null references public.assignments (id) on delete cascade,
  student_id          uuid not null references public.profiles (id) on delete cascade,
  status              text not null default 'assigned'
                      check (status in ('assigned', 'submitted', 'returned', 'marked')),
  mark                numeric(5, 2),
  feedback            text,
  feedback_file_path  text,
  submitted_at        timestamptz,
  updated_at          timestamptz not null default now(),
  unique (assignment_id, student_id)
);
create trigger assignment_submissions_updated_at before update on public.assignment_submissions
  for each row execute function app.set_updated_at();

-- ---------- Writing & speaking work ----------
create table public.writing_submissions (
  id                uuid primary key default gen_random_uuid(),
  student_id        uuid not null references public.profiles (id) on delete cascade,
  writing_task_id   uuid not null references public.writing_tasks (id),
  attempt_id        uuid references public.exam_attempts (id) on delete cascade,
  assignment_id     uuid references public.assignments (id) on delete set null,
  body              text not null default '',
  word_count        integer not null default 0,
  status            text not null default 'draft'
                    check (status in ('draft', 'submitted', 'marked', 'returned')),
  started_at        timestamptz not null default now(),
  submitted_at      timestamptz,
  updated_at        timestamptz not null default now()
);
create index on public.writing_submissions (student_id);
create trigger writing_submissions_updated_at before update on public.writing_submissions
  for each row execute function app.set_updated_at();

create table public.speaking_recordings (
  id                 uuid primary key default gen_random_uuid(),
  student_id         uuid not null references public.profiles (id) on delete cascade,
  speaking_task_id   uuid not null references public.speaking_tasks (id),
  attempt_id         uuid references public.exam_attempts (id) on delete cascade,
  assignment_id      uuid references public.assignments (id) on delete set null,
  question_index     smallint not null default 0,
  storage_path       text not null,   -- private "recordings" bucket (may move to UZ servers, B9)
  duration_seconds   numeric(6, 2),
  transcript         text,
  created_at         timestamptz not null default now()
);
create index on public.speaking_recordings (student_id);

-- One mark for one writing task, or for one speaking part within an attempt/assignment.
create table public.assessments (
  id                     uuid primary key default gen_random_uuid(),
  student_id             uuid not null references public.profiles (id) on delete cascade,
  writing_submission_id  uuid references public.writing_submissions (id) on delete cascade,
  speaking_task_id       uuid references public.speaking_tasks (id),
  attempt_id             uuid references public.exam_attempts (id) on delete cascade,
  assessor_type          public.assessor_type not null,
  assessor_id            uuid references public.profiles (id) on delete set null,
  mark                   numeric(3, 1) not null,
  criteria               jsonb,        -- per-criterion notes from the marking guide
  comments               text,
  is_final               boolean not null default false,
  created_at             timestamptz not null default now(),
  check (num_nonnulls(writing_submission_id, speaking_task_id) = 1),
  check (assessor_type = 'ai' or assessor_id is not null)
);
create index on public.assessments (student_id);
-- At most one FINAL mark per writing submission; teacher mark overrides AI (B8)
create unique index assessments_one_final_writing on public.assessments (writing_submission_id)
  where is_final and writing_submission_id is not null;

-- ---------- Scoring ----------
create table public.score_conversion_tables (
  id          uuid primary key default gen_random_uuid(),
  skill       public.skill not null check (skill in ('listening', 'reading', 'writing', 'speaking')),
  version     integer not null,
  points      jsonb not null,   -- [[raw, scaled], ...] ascending; values between points are interpolated
  is_active   boolean not null default false,
  note        text,
  created_at  timestamptz not null default now(),
  unique (skill, version)
);
create unique index score_conversion_one_active on public.score_conversion_tables (skill) where is_active;

create table public.exam_results (
  id                   uuid primary key default gen_random_uuid(),
  attempt_id           uuid not null unique references public.exam_attempts (id) on delete cascade,
  student_id           uuid not null references public.profiles (id) on delete cascade,
  listening_score      numeric(4, 1),
  reading_score        numeric(4, 1),
  writing_score        numeric(4, 1),
  speaking_score       numeric(4, 1),
  average_score        numeric(4, 1),
  estimated_level      text check (estimated_level in ('below_B1', 'B1', 'B2', 'C1')),
  conversion_versions  jsonb,
  breakdown            jsonb,   -- by part and task type, strengths/weaknesses
  label                text not null default 'CEFR75.uz practice estimate, not an official result',
  created_at           timestamptz not null default now()
);
create index on public.exam_results (student_id);

-- ---------- Practice ----------
create table public.exercises (
  id               uuid primary key default gen_random_uuid(),
  title            jsonb not null,
  skill            public.skill not null,
  item_group_ids   uuid[] not null default '{}',
  status           public.content_status not null default 'draft',
  author_id        uuid references public.profiles (id) on delete set null,
  organisation_id  uuid references public.organisations (id) on delete cascade,
  created_at       timestamptz not null default now()
);

create table public.exercise_attempts (
  id            uuid primary key default gen_random_uuid(),
  exercise_id   uuid references public.exercises (id) on delete cascade,
  item_group_id uuid references public.item_groups (id) on delete cascade,
  student_id    uuid not null references public.profiles (id) on delete cascade,
  answers       jsonb not null default '{}'::jsonb,
  score         numeric(5, 2),
  max_score     numeric(5, 2),
  started_at    timestamptz not null default now(),
  completed_at  timestamptz,
  check (num_nonnulls(exercise_id, item_group_id) >= 1)
);
create index on public.exercise_attempts (student_id, started_at desc);

-- ---------- Progress & engagement ----------
create table public.progress_events (
  id                uuid primary key default gen_random_uuid(),
  student_id        uuid not null references public.profiles (id) on delete cascade,
  event_type        text not null,   -- lesson_completed, exercise_completed, mock_completed, words_reviewed...
  skill             public.skill,
  exam_part         text,
  task_type         public.task_type,
  ref_id            uuid,
  correct           integer,
  total             integer,
  duration_seconds  integer,
  data              jsonb,
  created_at        timestamptz not null default now()
);
create index on public.progress_events (student_id, created_at desc);

create table public.vocab_reviews (
  student_id        uuid not null references public.profiles (id) on delete cascade,
  vocab_item_id     uuid not null references public.vocab_items (id) on delete cascade,
  ease              numeric(4, 2) not null default 2.5,
  interval_days     integer not null default 0,
  repetitions       integer not null default 0,
  due_at            timestamptz not null default now(),
  last_reviewed_at  timestamptz,
  in_notebook       boolean not null default false,
  note              text,
  primary key (student_id, vocab_item_id)
);
create index on public.vocab_reviews (student_id, due_at);

create table public.achievements (
  id           uuid primary key default gen_random_uuid(),
  code         text not null unique,
  title        jsonb not null,
  description  jsonb,
  icon         text
);

create table public.user_achievements (
  user_id         uuid not null references public.profiles (id) on delete cascade,
  achievement_id  uuid not null references public.achievements (id) on delete cascade,
  earned_at       timestamptz not null default now(),
  primary key (user_id, achievement_id)
);

create table public.streaks (
  user_id           uuid primary key references public.profiles (id) on delete cascade,
  current_days      integer not null default 0,
  longest_days      integer not null default 0,
  last_active_date  date
);

create table public.points_ledger (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  points      integer not null,
  reason      text not null,
  created_at  timestamptz not null default now()
);
create index on public.points_ledger (user_id);

create table public.certificates (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  kind        text not null,      -- course_completion, milestone
  title       text not null,
  data        jsonb,
  issued_at   timestamptz not null default now()
);

-- ---------- Communication ----------
create table public.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  kind        text not null,
  payload     jsonb not null default '{}'::jsonb,
  read_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index on public.notifications (user_id, created_at desc);

create table public.announcements (
  id               uuid primary key default gen_random_uuid(),
  author_id        uuid not null references public.profiles (id) on delete cascade,
  group_id         uuid references public.groups (id) on delete cascade,
  organisation_id  uuid references public.organisations (id) on delete cascade,
  title            text not null,
  body             text not null,
  created_at       timestamptz not null default now()
  -- both group_id and organisation_id null = platform-wide (admins only)
);

create table public.messages (
  id            uuid primary key default gen_random_uuid(),
  sender_id     uuid not null references public.profiles (id) on delete cascade,
  recipient_id  uuid not null references public.profiles (id) on delete cascade,
  body          text not null check (length(body) between 1 and 5000),
  read_at       timestamptz,
  created_at    timestamptz not null default now()
);
create index on public.messages (recipient_id, created_at desc);
create index on public.messages (sender_id, created_at desc);

-- ---------- Business ----------
create table public.plans (
  id           uuid primary key default gen_random_uuid(),
  code         text not null unique,
  name         jsonb not null,
  audience     text not null check (audience in ('student', 'teacher', 'organisation')),
  price_uzs    bigint not null default 0 check (price_uzs >= 0),
  period_days  integer,
  features     jsonb not null default '{}'::jsonb,
  ai_limits    jsonb not null default '{}'::jsonb,   -- {"writing_checks_per_month": 10, ...}
  is_active    boolean not null default true
);

create table public.subscriptions (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid references public.profiles (id) on delete cascade,
  organisation_id  uuid references public.organisations (id) on delete cascade,
  plan_id          uuid not null references public.plans (id),
  status           text not null default 'pending'
                   check (status in ('pending', 'active', 'expired', 'cancelled')),
  seats            integer,
  starts_at        timestamptz,
  ends_at          timestamptz,
  created_at       timestamptz not null default now(),
  check (num_nonnulls(user_id, organisation_id) = 1)
);
create index on public.subscriptions (user_id);

create table public.payments (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid references public.profiles (id) on delete set null,
  organisation_id  uuid references public.organisations (id) on delete set null,
  plan_id          uuid references public.plans (id),
  subscription_id  uuid references public.subscriptions (id),
  provider         text not null check (provider in ('click', 'payme', 'uzum', 'manual', 'mock')),
  provider_txn_id  text,
  amount_uzs       bigint not null check (amount_uzs >= 0),
  state            text not null default 'created'
                   check (state in ('created', 'pending', 'paid', 'cancelled', 'refunded', 'failed')),
  raw_log          jsonb not null default '[]'::jsonb,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (provider, provider_txn_id)
);
create trigger payments_updated_at before update on public.payments
  for each row execute function app.set_updated_at();

-- ---------- Control ----------
create table public.ai_usage (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid references public.profiles (id) on delete set null,
  feature        text not null,
  provider       text not null,
  input_tokens   integer,
  output_tokens  integer,
  cost_usd       numeric(10, 5),
  created_at     timestamptz not null default now()
);
create index on public.ai_usage (user_id, created_at desc);

create table public.audit_log (
  id          bigint generated always as identity primary key,
  actor_id    uuid references public.profiles (id) on delete set null,
  action      text not null,
  entity      text not null,
  entity_id   text,
  details     jsonb,
  created_at  timestamptz not null default now()
);
create index on public.audit_log (entity, entity_id);

-- Background job queue (B14.5): AI marking, audio processing, reports
create table public.jobs (
  id          bigint generated always as identity primary key,
  kind        text not null,
  payload     jsonb not null,
  status      text not null default 'queued' check (status in ('queued', 'running', 'done', 'failed')),
  attempts    integer not null default 0,
  run_after   timestamptz not null default now(),
  last_error  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index on public.jobs (status, run_after);
create trigger jobs_updated_at before update on public.jobs
  for each row execute function app.set_updated_at();
