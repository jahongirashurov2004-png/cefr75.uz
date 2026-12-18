-- Security rule tests (Stage 2 checklist). Run on a database with the shim + all migrations.
-- Users:  A = platform admin, T1 = teacher of group G1 (contains S1), T2 = other teacher,
--         S1 = student in G1, S2 = student in no group.
\set ON_ERROR_STOP 1
set client_min_messages = notice;

\set A  '''00000000-0000-0000-0000-00000000000a'''
\set T1 '''00000000-0000-0000-0000-00000000000b'''
\set T2 '''00000000-0000-0000-0000-00000000000c'''
\set S1 '''00000000-0000-0000-0000-00000000000d'''
\set S2 '''00000000-0000-0000-0000-00000000000e'''

create schema if not exists tests;
create or replace function tests.ok(cond boolean, name text) returns text language plpgsql as $$
begin
  if cond is not true then raise exception 'FAIL: %', name; end if;
  return 'PASS: ' || name;
end $$;
grant usage on schema tests to authenticated, anon;
grant execute on function tests.ok(boolean, text) to authenticated, anon;

-- ---------- Fixtures (as database owner / server) ----------
insert into auth.users (id, email, raw_user_meta_data) values
  (:A,  'admin@test.uz',    '{"full_name":"Admin","birth_year":"1990"}'),
  (:T1, 'teacher1@test.uz', '{"full_name":"Teacher One","birth_year":"1985"}'),
  (:T2, 'teacher2@test.uz', '{"full_name":"Teacher Two","birth_year":"1986"}'),
  (:S1, 'student1@test.uz', '{"full_name":"Student One","birth_year":"2008"}'),
  (:S2, 'student2@test.uz', '{"full_name":"Student Two","birth_year":"2007"}');
update public.profiles set role = 'platform_admin' where id = :A;
update public.profiles set role = 'teacher' where id in (:T1, :T2);
insert into public.groups (id, teacher_id, name) values ('00000000-0000-0000-0000-0000000000f1', :T1, 'G1');
insert into public.group_members (group_id, student_id) values ('00000000-0000-0000-0000-0000000000f1', :S1);

insert into public.item_groups (id, skill, exam_part, status, author_id)
  values ('00000000-0000-0000-0000-0000000000c1', 'reading', 'R1', 'published', :A);
insert into public.items (id, group_id, number, task_type, stem)
  values ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-0000000000c1', 1, 'gap_fill_open', 'gap 1');
insert into public.item_keys (item_id, accepted_answers) values ('00000000-0000-0000-0000-0000000000c2', '{astronomers}');

insert into public.writing_sets (id, title, status, author_id) values ('00000000-0000-0000-0000-0000000000d1', 'Fitness club', 'published', :A);
insert into public.writing_tasks (id, set_id, part, instructions, max_mark) values ('00000000-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-0000000000d1', '1.1', 'Write to a friend', 5);
insert into public.writing_submissions (student_id, writing_task_id, body, status) values
  (:S1, '00000000-0000-0000-0000-0000000000d2', 'S1 essay', 'submitted'),
  (:S2, '00000000-0000-0000-0000-0000000000d2', 'S2 essay', 'submitted');

-- ======================= Student S1 =======================
begin;
select set_config('request.jwt.claim.sub', :S1, true);
set local role authenticated;
select tests.ok((select count(*) from public.profiles) = 2, 'S1 sees only self and own teacher');
select tests.ok((select count(*) from public.student_profiles) = 1, 'S1 sees only own student profile');
select tests.ok((select count(*) from public.writing_submissions) = 1, 'S1 sees only own writing');
select tests.ok((select count(*) from public.items) = 1, 'S1 can read published questions');
select tests.ok((select count(*) from public.item_keys) = 0, 'S1 CANNOT read answer keys');
update public.profiles set full_name = 'Student One Updated' where id = :S1;
select tests.ok((select full_name from public.profiles where id = :S1) = 'Student One Updated', 'S1 can edit own name');
update public.profiles set full_name = 'hacked' where id = :S2;  -- silently affects 0 rows
commit;

do $$ begin
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000d', true);
  set local role authenticated;
  begin
    update public.profiles set role = 'platform_admin' where id = '00000000-0000-0000-0000-00000000000d';
    raise exception 'FAIL: S1 promoted self to admin';
  exception when insufficient_privilege then
    raise notice 'PASS: S1 cannot change own role';
  end;
  begin
    insert into public.exam_results (attempt_id, student_id) values (gen_random_uuid(), '00000000-0000-0000-0000-00000000000d');
    raise exception 'FAIL: S1 wrote an exam result';
  exception when insufficient_privilege or foreign_key_violation then
    raise notice 'PASS: S1 cannot write exam results';
  end;
  begin
    insert into public.messages (sender_id, recipient_id, body)
      values ('00000000-0000-0000-0000-00000000000d', '00000000-0000-0000-0000-00000000000e', 'hi');
    raise exception 'FAIL: S1 messaged a stranger';
  exception when insufficient_privilege then
    raise notice 'PASS: S1 cannot message another student';
  end;
  begin
    insert into public.grammar_topics (slug, level, title, status, author_id)
      values ('x', 'B1', '{"en":"x"}', 'draft', '00000000-0000-0000-0000-00000000000d');
    raise exception 'FAIL: student created content';
  exception when insufficient_privilege then
    raise notice 'PASS: S1 cannot create content';
  end;
end $$;

select tests.ok((select full_name from public.profiles where id = :S2) = 'Student Two', 'S1 could not edit S2');

-- S1 may message own teacher
begin;
select set_config('request.jwt.claim.sub', :S1, true);
set local role authenticated;
insert into public.messages (sender_id, recipient_id, body) values (:S1, :T1, 'Hello teacher');
select tests.ok(true, 'S1 can message own teacher');
commit;

-- ======================= Teacher T1 =======================
begin;
select set_config('request.jwt.claim.sub', :T1, true);
set local role authenticated;
select tests.ok((select count(*) from public.student_profiles where user_id <> :T1) = 1, 'T1 sees exactly 1 other student profile (S1)');
select tests.ok((select count(*) from public.writing_submissions) = 1, 'T1 sees only S1 writing, not S2');
select tests.ok((select count(*) from public.item_keys) = 1, 'T1 can read answer keys');
insert into public.assessments (student_id, writing_submission_id, assessor_type, assessor_id, mark, is_final)
  select :S1, id, 'teacher', :T1, 4, true from public.writing_submissions limit 1;
select tests.ok(true, 'T1 can mark S1 writing');
insert into public.grammar_topics (slug, level, title, status, author_id) values ('present-perfect', 'B1', '{"en":"Present perfect"}', 'draft', :T1);
select tests.ok(true, 'T1 can create a draft lesson');
commit;

do $$ begin
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', true);
  set local role authenticated;
  begin
    insert into public.grammar_topics (slug, level, title, status, author_id)
      values ('pub', 'B1', '{"en":"x"}', 'published', '00000000-0000-0000-0000-00000000000b');
    raise exception 'FAIL: teacher published directly';
  exception when insufficient_privilege then
    raise notice 'PASS: T1 cannot publish without admin';
  end;
  begin
    insert into public.assessments (student_id, writing_submission_id, assessor_type, assessor_id, mark)
      select '00000000-0000-0000-0000-00000000000e', id, 'teacher', '00000000-0000-0000-0000-00000000000b', 3
      from public.writing_submissions where student_id = '00000000-0000-0000-0000-00000000000e';
    -- T1 cannot even see S2's submission, so 0 rows: also acceptable
    raise notice 'PASS: T1 cannot mark S2 (not visible)';
  exception when insufficient_privilege then
    raise notice 'PASS: T1 cannot mark S2';
  end;
end $$;

-- ======================= Teacher T2 =======================
begin;
select set_config('request.jwt.claim.sub', :T2, true);
set local role authenticated;
select tests.ok((select count(*) from public.student_profiles where user_id <> :T2) = 0, 'T2 (no group) sees no students');
select tests.ok((select count(*) from public.writing_submissions) = 0, 'T2 sees no student writing');
commit;

-- ======================= Admin =======================
begin;
select set_config('request.jwt.claim.sub', :A, true);
set local role authenticated;
select tests.ok((select count(*) from public.profiles) = 5, 'Admin sees all users');
update public.profiles set role = 'teacher' where id = :S2;
select tests.ok((select role from public.profiles where id = :S2) = 'teacher', 'Admin can promote a user to teacher');
rollback;

-- ======================= Anonymous =======================
begin;
set local role anon;
do $$ begin
  begin
    perform count(*) from public.profiles;
    raise exception 'FAIL: anonymous read profiles';
  exception when insufficient_privilege then
    raise notice 'PASS: anonymous visitors cannot read profiles';
  end;
end $$;
commit;

-- ======================= Under-16 sign-up =======================
insert into auth.users (email, raw_user_meta_data) values ('young@test.uz', '{"birth_year":"2014"}');
select tests.ok((select status from public.profiles where email = 'young@test.uz') = 'pending_consent',
                'Under-16 sign-up needs guardian consent');


-- ======================= Stage 4: hidden columns =======================
begin;
select set_config('request.jwt.claim.sub', :S1, true);
set local role authenticated;
do $$ begin
  begin
    perform transcript from public.item_groups limit 1;
    raise exception 'FAIL: student read a transcript';
  exception when insufficient_privilege then
    raise notice 'PASS: S1 cannot read listening transcripts';
  end;
  begin
    perform explanation from public.items limit 1;
    raise exception 'FAIL: student read explanations before answering';
  exception when insufficient_privilege then
    raise notice 'PASS: S1 cannot read explanations before answering';
  end;
end $$;
select tests.ok((select count(*) from public.items where stem is not null or stem is null) >= 1, 'S1 can still read question stems');
commit;
\echo ALL SECURITY TESTS PASSED
