-- CEFR75.uz — Content library: teachers create Writing sets, Speaking sets, grammar topics and word lists
-- in the studio, with the same review workflow as Reading/Listening sets (draft → in review → published).

alter table public.writing_sets  add column if not exists review_note text;
alter table public.speaking_sets add column if not exists review_note text;
alter table public.grammar_topics add column if not exists review_note text;

-- A word list (vocabulary topic) with its own name and review status. Words keep their "topic" slug.
create table if not exists public.vocab_topics (
  slug         text primary key check (slug ~ '^[a-z0-9_-]{1,40}$'),
  title        jsonb not null default '{}'::jsonb,   -- {"en": "...", "uz": "...", "ru": "..."}
  status       public.content_status not null default 'draft',
  author_id    uuid references public.profiles (id) on delete set null,
  review_note  text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create trigger vocab_topics_updated_at before update on public.vocab_topics
  for each row execute function app.set_updated_at();

alter table public.vocab_topics enable row level security;
create policy vocab_topics_select on public.vocab_topics for select to authenticated
  using (app.can_read_content(status, author_id, null));
grant select on public.vocab_topics to authenticated;
grant select, insert, update, delete on public.vocab_topics to service_role;

-- The eight word lists loaded so far.
insert into public.vocab_topics (slug, title, status) values
  ('education',   '{"en":"Education","uz":"Ta’lim","ru":"Образование"}', 'published'),
  ('work',        '{"en":"Work and jobs","uz":"Ish va kasblar","ru":"Работа и профессии"}', 'published'),
  ('technology',  '{"en":"Technology","uz":"Texnologiya","ru":"Технологии"}', 'published'),
  ('environment', '{"en":"Environment","uz":"Atrof-muhit","ru":"Окружающая среда"}', 'published'),
  ('health',      '{"en":"Health","uz":"Salomatlik","ru":"Здоровье"}', 'published'),
  ('travel',      '{"en":"Travel and transport","uz":"Sayohat va transport","ru":"Путешествия и транспорт"}', 'published'),
  ('city',        '{"en":"City and home","uz":"Shahar va uy","ru":"Город и дом"}', 'published'),
  ('media',       '{"en":"Media and communication","uz":"OAV va muloqot","ru":"СМИ и общение"}', 'published')
on conflict (slug) do nothing;
