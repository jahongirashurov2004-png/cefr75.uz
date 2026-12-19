-- CEFR75.uz — Stage 7: Grammar and Vocabulary centres.
--
-- Grammar exercises belong to a grammar topic. Students may read the questions; the answers and
-- explanations live in grammar_keys, which only editors can read — marking happens on the server.

create table if not exists public.grammar_exercises (
  id        uuid primary key default gen_random_uuid(),
  topic_id  uuid not null references public.grammar_topics (id) on delete cascade,
  section   text not null default 'practice' check (section in ('practice', 'test')),
  position  integer not null default 0,
  -- choose: pick one option · gap: type the missing form · error: tap the wrong word · order: build the sentence
  kind      text not null check (kind in ('choose', 'gap', 'error', 'order')),
  prompt    text not null,          -- "___" marks the gap; for "order" the words are in options
  options   text[] not null default '{}',
  hint      text,                   -- e.g. the base verb "(go)"
  unique (topic_id, section, position)
);
create index if not exists grammar_exercises_topic_idx on public.grammar_exercises (topic_id, section, position);

create table if not exists public.grammar_keys (
  exercise_id  uuid primary key references public.grammar_exercises (id) on delete cascade,
  answers      text[] not null,     -- accepted answers (choose/gap/error: the option or word; order: the sentence)
  explanation  jsonb                -- {"uz": "...", "ru": "...", "en": "..."}
);

alter table public.grammar_exercises enable row level security;
alter table public.grammar_keys enable row level security;

create or replace function app.can_read_grammar_topic(p_topic uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.grammar_topics t where t.id = p_topic
                 and app.can_read_content(t.status, t.author_id, null))
$$;
create or replace function app.can_edit_grammar_topic(p_topic uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.grammar_topics t where t.id = p_topic
                 and (t.author_id = auth.uid() or app.is_platform_admin())
                 and app.can_write_content(t.status, t.author_id, null))
$$;
grant execute on function app.can_read_grammar_topic(uuid), app.can_edit_grammar_topic(uuid) to authenticated, service_role;

create policy grammar_ex_select on public.grammar_exercises for select to authenticated
  using (app.can_read_grammar_topic(topic_id));
create policy grammar_ex_write on public.grammar_exercises for all to authenticated
  using (app.can_edit_grammar_topic(topic_id)) with check (app.can_edit_grammar_topic(topic_id));

-- Keys: editors only (students get them from the server after answering).
create policy grammar_keys_editor on public.grammar_keys for all to authenticated
  using (exists (select 1 from public.grammar_exercises e where e.id = exercise_id and app.can_edit_grammar_topic(e.topic_id)))
  with check (exists (select 1 from public.grammar_exercises e where e.id = exercise_id and app.can_edit_grammar_topic(e.topic_id)));

grant select, insert, update, delete on public.grammar_exercises, public.grammar_keys to authenticated;
grant select, insert, update, delete on public.grammar_exercises, public.grammar_keys to service_role;

-- Vocabulary: the personal notebook and "words I am learning" are rows in vocab_reviews.
create index if not exists vocab_reviews_notebook_idx on public.vocab_reviews (student_id) where in_notebook;
create index if not exists vocab_items_topic_idx on public.vocab_items (topic, level) where status = 'published';
