-- CEFR75.uz — Migration 9: content studio
-- 1. A note from the reviewer when a set is sent back to its author.
-- 2. A private storage bucket for audio and images uploaded in the studio
--    (files are reached only through short-lived signed URLs made on the server).

alter table public.item_groups add column if not exists review_note text;
alter table public.item_groups add column if not exists submitted_at timestamptz;

-- item_groups uses column-level SELECT grants (migration 8): new columns must be granted explicitly.
grant select (review_note, submitted_at) on public.item_groups to authenticated;

-- Storage exists on Supabase only (the local test database has no storage schema).
do $$
begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('content-media', 'content-media', false, 15728640,
            array['audio/mpeg', 'audio/mp4', 'audio/x-m4a', 'audio/wav', 'audio/x-wav', 'image/png', 'image/jpeg', 'image/webp'])
    on conflict (id) do nothing;
  end if;
end $$;
