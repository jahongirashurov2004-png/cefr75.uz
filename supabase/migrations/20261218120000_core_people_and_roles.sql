-- CEFR75.uz — Migration 1: people, organisations, roles, helper functions
-- Principles: roles are never chosen by the user; every table gets RLS (migration 4);
-- helper functions live in the private `app` schema (not exposed through the API).

create schema if not exists app;
grant usage on schema app to authenticated, anon, service_role;

-- ---------- Enums ----------
create type public.user_role      as enum ('student', 'teacher', 'school_admin', 'platform_admin', 'guardian');
create type public.cefr_level     as enum ('A1', 'A2', 'B1', 'B2', 'C1');
create type public.account_status as enum ('active', 'pending_consent', 'pending_approval', 'suspended', 'deactivated');
create type public.app_locale     as enum ('uz', 'ru', 'en');
create type public.org_role       as enum ('school_admin', 'teacher', 'student');

-- ---------- updated_at helper ----------
create or replace function app.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------- Profiles (1:1 with auth.users) ----------
create table public.profiles (
  id                  uuid primary key references auth.users (id) on delete cascade,
  role                public.user_role      not null default 'student',
  status              public.account_status not null default 'active',
  full_name           text,
  email               text,
  phone               text,
  interface_locale    public.app_locale not null default 'uz',
  explanation_locale  public.app_locale not null default 'uz'
                      check (explanation_locale in ('uz', 'ru')),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function app.set_updated_at();

create table public.organisations (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  region      text,
  seat_limit  integer check (seat_limit is null or seat_limit >= 0),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create trigger organisations_updated_at before update on public.organisations
  for each row execute function app.set_updated_at();

create table public.organisation_members (
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  user_id         uuid not null references public.profiles (id) on delete cascade,
  role_in_org     public.org_role not null,
  created_at      timestamptz not null default now(),
  primary key (organisation_id, user_id)
);
create index on public.organisation_members (user_id);

create table public.student_profiles (
  user_id          uuid primary key references public.profiles (id) on delete cascade,
  birth_year       integer check (birth_year between 1920 and 2030),
  current_level    public.cefr_level,
  target_level     public.cefr_level,
  school_name      text,
  grade            smallint check (grade between 1 and 11),
  updated_at       timestamptz not null default now()
);
create trigger student_profiles_updated_at before update on public.student_profiles
  for each row execute function app.set_updated_at();

create table public.teacher_profiles (
  user_id     uuid primary key references public.profiles (id) on delete cascade,
  bio         text,
  verified    boolean not null default false,
  updated_at  timestamptz not null default now()
);
create trigger teacher_profiles_updated_at before update on public.teacher_profiles
  for each row execute function app.set_updated_at();

create table public.groups (
  id               uuid primary key default gen_random_uuid(),
  organisation_id  uuid references public.organisations (id) on delete set null,
  teacher_id       uuid not null references public.profiles (id) on delete cascade,
  name             text not null,
  level            public.cefr_level,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index on public.groups (teacher_id);
create index on public.groups (organisation_id);
create trigger groups_updated_at before update on public.groups
  for each row execute function app.set_updated_at();

create table public.group_members (
  group_id    uuid not null references public.groups (id) on delete cascade,
  student_id  uuid not null references public.profiles (id) on delete cascade,
  joined_at   timestamptz not null default now(),
  primary key (group_id, student_id)
);
create index on public.group_members (student_id);

-- Parent/guardian consent for students under 16 (B9)
create table public.guardian_consents (
  id              uuid primary key default gen_random_uuid(),
  student_id      uuid not null references public.profiles (id) on delete cascade,
  guardian_name   text,
  guardian_email  text,
  guardian_phone  text,
  method          text not null default 'email' check (method in ('email', 'sms', 'in_person')),
  token_hash      text,            -- hash of the one-time confirmation token (never the token itself)
  requested_at    timestamptz not null default now(),
  expires_at      timestamptz,
  consented_at    timestamptz,
  revoked_at      timestamptz
);
create index on public.guardian_consents (student_id);

-- Record of each user's consent to data processing (Personal Data Law)
create table public.consent_records (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles (id) on delete cascade,
  policy_version  text not null,
  purposes        text[] not null,
  accepted_at     timestamptz not null default now()
);
create index on public.consent_records (user_id);

-- ---------- Helper functions used by security rules ----------
-- SECURITY DEFINER so they can read role tables without recursive RLS checks.

create or replace function app.my_role()
returns public.user_role language sql stable security definer set search_path = '' as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function app.is_platform_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles
                 where id = auth.uid() and role = 'platform_admin' and status = 'active')
$$;

create or replace function app.is_teacher()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles
                 where id = auth.uid() and role in ('teacher', 'school_admin', 'platform_admin')
                   and status = 'active')
$$;

-- Is the current user the teacher of a group that contains this student?
create or replace function app.teaches_student(p_student uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.group_members gm
    join public.groups g on g.id = gm.group_id
    where gm.student_id = p_student and g.teacher_id = auth.uid()
  )
$$;

-- Is the current user a school admin of an organisation this user belongs to?
create or replace function app.school_admin_of(p_user uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.organisation_members me
    join public.organisation_members them on them.organisation_id = me.organisation_id
    where me.user_id = auth.uid() and me.role_in_org = 'school_admin'
      and them.user_id = p_user
  )
$$;

create or replace function app.is_org_admin(p_org uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.organisation_members
                 where organisation_id = p_org and user_id = auth.uid()
                   and role_in_org = 'school_admin')
$$;

create or replace function app.is_org_member(p_org uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.organisation_members
                 where organisation_id = p_org and user_id = auth.uid())
$$;

create or replace function app.is_group_member(p_group uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.group_members
                 where group_id = p_group and student_id = auth.uid())
$$;

create or replace function app.is_group_teacher(p_group uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.groups where id = p_group and teacher_id = auth.uid())
$$;

-- Master rule: may the current user see this student's private data?
create or replace function app.can_view_student(p_student uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select p_student = auth.uid()
      or app.is_platform_admin()
      or app.teaches_student(p_student)
      or app.school_admin_of(p_student)
$$;

-- Is this user one of my teachers? (lets students see their teacher's name)
create or replace function app.is_my_teacher(p_teacher uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.group_members gm
    join public.groups g on g.id = gm.group_id
    where gm.student_id = auth.uid() and g.teacher_id = p_teacher
  )
$$;

grant execute on all functions in schema app to authenticated, service_role;

-- ---------- Protect role and status from self-editing ----------
-- Through the API (roles anon/authenticated) only a platform admin may change role or status.
-- Server code (service_role) and database owners are not restricted.
-- NOT security definer: it must see the caller's role (authenticated/anon), not the owner's.
create or replace function app.guard_profile_privileges()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user in ('authenticated', 'anon')
     and (new.role is distinct from old.role or new.status is distinct from old.status)
     and not app.is_platform_admin() then
    raise exception 'Only a platform admin can change role or account status'
      using errcode = '42501';
  end if;
  return new;
end $$;
create trigger profiles_guard_privileges before update on public.profiles
  for each row execute function app.guard_profile_privileges();

-- ---------- New sign-up → profile ----------
-- Everyone who signs up starts as a STUDENT. Teachers are promoted by an admin.
-- Students under 16 start as pending_consent until a guardian confirms.
create or replace function app.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_meta        jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_birth_year  integer;
  v_locale      public.app_locale := 'uz';
  v_status      public.account_status := 'active';
begin
  begin
    v_birth_year := nullif(v_meta ->> 'birth_year', '')::integer;
  exception when others then
    v_birth_year := null;
  end;

  if v_meta ->> 'locale' in ('uz', 'ru', 'en') then
    v_locale := (v_meta ->> 'locale')::public.app_locale;
  end if;

  if v_birth_year is not null
     and extract(year from now())::integer - v_birth_year < 16 then
    v_status := 'pending_consent';
  end if;

  insert into public.profiles (id, role, status, full_name, email, interface_locale, explanation_locale)
  values (new.id, 'student', v_status, nullif(v_meta ->> 'full_name', ''), new.email, v_locale,
          case when v_locale = 'ru' then 'ru'::public.app_locale else 'uz'::public.app_locale end);

  insert into public.student_profiles (user_id, birth_year)
  values (new.id, v_birth_year);

  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function app.handle_new_user();
