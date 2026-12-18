-- CEFR75.uz — Migration 2: learning content and the question bank
-- Multilingual text is stored as jsonb: {"uz": "...", "ru": "...", "en": "..."} (B13).
-- Answer keys live in a separate table (item_keys) that students can never read (B6.3).

create type public.content_status as enum ('draft', 'in_review', 'published', 'archived');
create type public.skill          as enum ('listening', 'reading', 'writing', 'speaking', 'grammar', 'vocabulary');
create type public.task_type      as enum ('choose_reply', 'gap_fill_open', 'matching_with_extras',
                                           'map_labelling', 'mcq', 'tfni');

create table public.media_assets (
  id            uuid primary key default gen_random_uuid(),
  bucket        text not null,
  path          text not null,
  mime_type     text,
  licence       text not null default 'CEFR75.uz original',
  source_label  text,
  uploaded_by   uuid references public.profiles (id) on delete set null,
  created_at    timestamptz not null default now(),
  unique (bucket, path)
);

-- ---------- Courses ----------
create table public.courses (
  id               uuid primary key default gen_random_uuid(),
  title            jsonb not null,
  description      jsonb,
  level            public.cefr_level,
  status           public.content_status not null default 'draft',
  author_id        uuid references public.profiles (id) on delete set null,
  organisation_id  uuid references public.organisations (id) on delete cascade, -- null = platform-wide
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create trigger courses_updated_at before update on public.courses
  for each row execute function app.set_updated_at();

create table public.units (
  id         uuid primary key default gen_random_uuid(),
  course_id  uuid not null references public.courses (id) on delete cascade,
  position   integer not null default 0,
  title      jsonb not null
);
create index on public.units (course_id);

create table public.lessons (
  id           uuid primary key default gen_random_uuid(),
  unit_id      uuid not null references public.units (id) on delete cascade,
  position     integer not null default 0,
  title        jsonb not null,
  lesson_type  text not null default 'mixed',
  body         jsonb not null default '{}'::jsonb,   -- ordered blocks: text, table, example, exercise refs
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index on public.lessons (unit_id);
create trigger lessons_updated_at before update on public.lessons
  for each row execute function app.set_updated_at();

-- ---------- Grammar & vocabulary ----------
create table public.grammar_topics (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique,
  level            public.cefr_level not null,
  position         integer not null default 0,
  title            jsonb not null,
  explanation      jsonb,
  rules            jsonb,
  examples         jsonb,
  common_mistakes  jsonb,
  status           public.content_status not null default 'draft',
  author_id        uuid references public.profiles (id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create trigger grammar_topics_updated_at before update on public.grammar_topics
  for each row execute function app.set_updated_at();

create table public.vocab_items (
  id              uuid primary key default gen_random_uuid(),
  word            text not null,
  part_of_speech  text,
  translation     jsonb,          -- {"uz": "...", "ru": "..."}
  definition      text,
  example         text,
  synonyms        text[] not null default '{}',
  antonyms        text[] not null default '{}',
  collocations    text[] not null default '{}',
  ipa             text,
  audio_asset_id  uuid references public.media_assets (id) on delete set null,
  level           public.cefr_level,
  topic           text,
  status          public.content_status not null default 'draft',
  author_id       uuid references public.profiles (id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index on public.vocab_items (level, topic);
create index on public.vocab_items (lower(word));
create trigger vocab_items_updated_at before update on public.vocab_items
  for each row execute function app.set_updated_at();

-- ---------- Question bank (Listening & Reading) ----------
-- exam_part codes: L1..L6, R1..R5 (Part A3/A4). Practice-only groups may use other codes.
create table public.item_groups (
  id                   uuid primary key default gen_random_uuid(),
  skill                public.skill not null check (skill in ('listening', 'reading', 'grammar', 'vocabulary')),
  exam_part            text,
  level                public.cefr_level,
  title                text,
  instructions         jsonb,          -- shown to student (en), with uz/ru help in practice mode
  stimulus             jsonb,          -- passage text, short texts, option lists, headings, map positions
  transcript           text,           -- listening only; shown only after completion
  audio_asset_id       uuid references public.media_assets (id) on delete set null,
  image_asset_id       uuid references public.media_assets (id) on delete set null,
  play_count           smallint not null default 2 check (play_count between 1 and 5),
  extra_options_count  smallint not null default 0,
  source_label         text not null default 'CEFR75.uz original practice material',
  status               public.content_status not null default 'draft',
  author_id            uuid references public.profiles (id) on delete set null,
  organisation_id      uuid references public.organisations (id) on delete cascade,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create index on public.item_groups (skill, exam_part, level, status);
create trigger item_groups_updated_at before update on public.item_groups
  for each row execute function app.set_updated_at();

create table public.items (
  id           uuid primary key default gen_random_uuid(),
  group_id     uuid not null references public.item_groups (id) on delete cascade,
  number       smallint not null,
  task_type    public.task_type not null,
  level        public.cefr_level,
  difficulty   numeric(4, 2),
  stem         text,
  options      jsonb,          -- e.g. [{"key":"A","text":"..."}]
  explanation  jsonb,          -- {"uz","ru","en"}; served only after answering
  tags         text[] not null default '{}',
  created_at   timestamptz not null default now(),
  unique (group_id, number)
);
create index on public.items (group_id);

-- Answer keys: never readable by students (B6.3). Marking happens on the server.
create table public.item_keys (
  item_id           uuid primary key references public.items (id) on delete cascade,
  correct_option    text,          -- for choose_reply / mcq / tfni / matching / map
  accepted_answers  text[] not null default '{}',  -- for gap_fill_open, e.g. {'7','seven'}
  word_limit_rule   text,          -- e.g. 'ONE WORD and/or A NUMBER'
  check (correct_option is not null or cardinality(accepted_answers) > 0)
);

-- ---------- Writing (new format, Part A5) ----------
create table public.writing_sets (
  id             uuid primary key default gen_random_uuid(),
  title          text not null,
  input_text     text,           -- the input email / notice for Part 1
  context        text,           -- situation description
  action_points  text[] not null default '{}',
  discussion_question text,      -- Part 2 prompt
  level          public.cefr_level,
  source_label   text not null default 'CEFR75.uz original practice material',
  status         public.content_status not null default 'draft',
  author_id      uuid references public.profiles (id) on delete set null,
  organisation_id uuid references public.organisations (id) on delete cascade,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create trigger writing_sets_updated_at before update on public.writing_sets
  for each row execute function app.set_updated_at();

create table public.writing_tasks (
  id            uuid primary key default gen_random_uuid(),
  set_id        uuid not null references public.writing_sets (id) on delete cascade,
  part          text not null check (part in ('1.1', '1.2', '2')),
  instructions  text not null,
  min_words     integer,
  max_words     integer,
  register      text check (register in ('informal', 'formal', 'neutral')),
  max_mark      numeric(3, 1) not null,
  unique (set_id, part)
);

-- ---------- Speaking (Part A6) ----------
create table public.speaking_sets (
  id             uuid primary key default gen_random_uuid(),
  title          text not null,
  topic          text,
  source_label   text not null default 'CEFR75.uz original practice material',
  status         public.content_status not null default 'draft',
  author_id      uuid references public.profiles (id) on delete set null,
  organisation_id uuid references public.organisations (id) on delete cascade,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create trigger speaking_sets_updated_at before update on public.speaking_sets
  for each row execute function app.set_updated_at();

create table public.speaking_tasks (
  id               uuid primary key default gen_random_uuid(),
  set_id           uuid not null references public.speaking_sets (id) on delete cascade,
  part             text not null check (part in ('1.1', '1.2', '2', '3')),
  questions        jsonb not null,   -- [{"text":"...","audio_asset_id":null,"speak_seconds":30}]
  image_asset_ids  uuid[] not null default '{}',
  for_against      jsonb,            -- Part 3: {"statement":"...","for":[...],"against":[...]}
  prep_seconds     integer not null default 0,
  max_mark         numeric(3, 1) not null,
  unique (set_id, part)
);
