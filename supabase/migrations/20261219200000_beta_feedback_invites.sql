-- CEFR75.uz — Beta readiness: feedback from users, invite-only sign-up, and platform settings.

-- ---------------------------------------------------------------- feedback
create table if not exists public.feedback (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid references public.profiles (id) on delete set null,
  category     text not null check (category in ('content', 'bug', 'idea', 'other')),
  message      text not null check (char_length(btrim(message)) between 3 and 2000),
  page         text check (char_length(page) <= 300),            -- path the user was on, e.g. /uz/practice/reading/...
  status       text not null default 'new' check (status in ('new', 'seen', 'resolved')),
  admin_note   text check (char_length(admin_note) <= 2000),
  created_at   timestamptz not null default now(),
  resolved_at  timestamptz
);
create index if not exists feedback_status_idx on public.feedback (status, created_at desc);

alter table public.feedback enable row level security;
-- Users send feedback as themselves and can read what they sent; the platform admin reads and manages all of it.
create policy feedback_insert_own on public.feedback for insert to authenticated
  with check (user_id = auth.uid() and status = 'new' and admin_note is null and resolved_at is null);
create policy feedback_select on public.feedback for select to authenticated
  using (user_id = auth.uid() or app.is_platform_admin());
create policy feedback_admin_update on public.feedback for update to authenticated
  using (app.is_platform_admin()) with check (app.is_platform_admin());
grant select, insert on public.feedback to authenticated;
grant update (status, admin_note, resolved_at) on public.feedback to authenticated;
grant select, insert, update, delete on public.feedback to service_role;

-- ---------------------------------------------------------------- settings
create table if not exists public.app_settings (
  key         text primary key check (key ~ '^[a-z_]{1,40}$'),
  value       jsonb not null,
  updated_at  timestamptz not null default now()
);
alter table public.app_settings enable row level security;
create policy app_settings_admin on public.app_settings for all to authenticated
  using (app.is_platform_admin()) with check (app.is_platform_admin());
grant select, insert, update on public.app_settings to authenticated;
grant select, insert, update, delete on public.app_settings to service_role;
insert into public.app_settings (key, value) values ('invite_only', 'true'::jsonb) on conflict (key) do nothing;

-- ---------------------------------------------------------------- invites
create table if not exists public.invite_codes (
  code        text primary key check (code ~ '^[A-Z0-9]{6,16}$'),
  note        text check (char_length(note) <= 200),             -- who it is for, e.g. "Class 9B, School 110"
  max_uses    int not null default 1 check (max_uses between 1 and 500),
  used_count  int not null default 0 check (used_count >= 0),
  expires_at  timestamptz,
  active      boolean not null default true,
  created_by  uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  check (used_count <= max_uses)
);
create table if not exists public.invite_redemptions (
  code        text not null references public.invite_codes (code) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  redeemed_at timestamptz not null default now(),
  primary key (code, user_id)
);
alter table public.invite_codes enable row level security;
alter table public.invite_redemptions enable row level security;
create policy invite_codes_admin on public.invite_codes for all to authenticated
  using (app.is_platform_admin()) with check (app.is_platform_admin());
create policy invite_redemptions_admin on public.invite_redemptions for select to authenticated
  using (app.is_platform_admin());
grant select, insert, update, delete on public.invite_codes to authenticated;
grant select on public.invite_redemptions to authenticated;
grant select, insert, update, delete on public.invite_codes, public.invite_redemptions to service_role;

-- Atomically takes one use of a code (true) or refuses (false). Server-only: called before creating the account.
create or replace function public.reserve_invite(p_code text) returns boolean
language sql security definer set search_path = public as $$
  with r as (
    update public.invite_codes
       set used_count = used_count + 1
     where code = upper(btrim(p_code)) and active and used_count < max_uses
       and (expires_at is null or expires_at > now())
    returning 1)
  select exists (select 1 from r);
$$;
-- Gives the use back when account creation failed after reserving.
create or replace function public.release_invite(p_code text) returns void
language sql security definer set search_path = public as $$
  update public.invite_codes set used_count = greatest(used_count - 1, 0) where code = upper(btrim(p_code));
$$;
revoke all on function public.reserve_invite(text), public.release_invite(text) from public, anon, authenticated;
grant execute on function public.reserve_invite(text), public.release_invite(text) to service_role;
