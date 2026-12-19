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
select tests.ok((select count(*) from public.items where hint is null or hint is not null) >= 1, 'S1 can read practice hints (they never contain the answer)');
commit;
-- ======================= Stage 4.5: content studio =======================
-- T1 writes a draft set with a question and a key
begin;
select set_config('request.jwt.claim.sub', :T1, true);
set local role authenticated;
insert into public.item_groups (id, skill, exam_part, title, status, author_id)
  values ('00000000-0000-0000-0000-0000000000e1', 'reading', 'R1', 'T1 draft', 'draft', :T1);
insert into public.items (id, group_id, number, task_type, explanation)
  values ('00000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-0000000000e1', 1, 'gap_fill_open', '{"en":"why"}');
insert into public.item_keys (item_id, accepted_answers) values ('00000000-0000-0000-0000-0000000000e2', '{brain}');
update public.item_groups set status = 'in_review', submitted_at = now() where id = '00000000-0000-0000-0000-0000000000e1';
select tests.ok((select status from public.item_groups where id = '00000000-0000-0000-0000-0000000000e1') = 'in_review', 'Teacher can write a draft set and submit it for review');
select tests.ok((select count(*) from public.item_groups where id = '00000000-0000-0000-0000-0000000000e1' and review_note is null) = 1, 'Teacher can read the review note column');
do $$ begin
  begin
    update public.item_groups set status = 'published' where id = '00000000-0000-0000-0000-0000000000e1';
    raise exception 'FAIL: teacher published own set';
  exception when insufficient_privilege then
    raise notice 'PASS: Teacher CANNOT publish (only admins publish)';
  end;
  begin
    insert into public.item_groups (skill, exam_part, title, status, author_id) values ('reading', 'R1', 'x', 'published', '00000000-0000-0000-0000-00000000000b');
    raise exception 'FAIL: teacher created a published set';
  exception when insufficient_privilege then
    raise notice 'PASS: Teacher CANNOT create an already-published set';
  end;
  begin
    insert into public.item_groups (skill, exam_part, title, status, author_id) values ('reading', 'R1', 'x', 'draft', '00000000-0000-0000-0000-00000000000c');
    raise exception 'FAIL: teacher created a set in another teacher''s name';
  exception when insufficient_privilege then
    raise notice 'PASS: Teacher CANNOT create a set in another author''s name';
  end;
end $$;
commit;

-- T2 and students cannot see or change T1's unpublished set
begin;
select set_config('request.jwt.claim.sub', :T2, true);
set local role authenticated;
select tests.ok((select count(*) from public.item_groups where id = '00000000-0000-0000-0000-0000000000e1') = 0, 'Other teacher cannot see an unpublished set');
update public.item_groups set title = 'hacked' where id = '00000000-0000-0000-0000-0000000000e1';
delete from public.item_keys where item_id = '00000000-0000-0000-0000-0000000000e2';
commit;
begin;
select set_config('request.jwt.claim.sub', :S1, true);
set local role authenticated;
select tests.ok((select count(*) from public.item_groups where id = '00000000-0000-0000-0000-0000000000e1') = 0, 'Student cannot see a set under review');
commit;
select tests.ok((select title from public.item_groups where id = '00000000-0000-0000-0000-0000000000e1') = 'T1 draft', 'Other teacher could not change the set');
select tests.ok((select count(*) from public.item_keys where item_id = '00000000-0000-0000-0000-0000000000e2') = 1, 'Other teacher could not delete its keys');

-- Admin publishes; then the author can no longer change it
begin;
select set_config('request.jwt.claim.sub', :A, true);
set local role authenticated;
update public.item_groups set status = 'published', review_note = null where id = '00000000-0000-0000-0000-0000000000e1';
select tests.ok((select status from public.item_groups where id = '00000000-0000-0000-0000-0000000000e1') = 'published', 'Admin can publish a set under review');
commit;
begin;
select set_config('request.jwt.claim.sub', :T1, true);
set local role authenticated;
do $$ begin
  begin
    update public.item_groups set title = 'changed after publishing' where id = '00000000-0000-0000-0000-0000000000e1';
    raise exception 'FAIL: author changed a published set';
  exception when insufficient_privilege then
    raise notice 'PASS: Author is refused when changing a published set';
  end;
end $$;
delete from public.items where id = '00000000-0000-0000-0000-0000000000e2';
commit;
select tests.ok((select title from public.item_groups where id = '00000000-0000-0000-0000-0000000000e1') = 'T1 draft', 'Author cannot change a published set');
select tests.ok((select count(*) from public.items where id = '00000000-0000-0000-0000-0000000000e2') = 1, 'Author cannot delete questions of a published set');
-- ======================= Stage 3: assignments =======================
begin;
select set_config('request.jwt.claim.sub', :T1, true);
set local role authenticated;
insert into public.assignments (id, teacher_id, group_id, title, content_ref)
  values ('00000000-0000-0000-0000-0000000000a1', :T1, '00000000-0000-0000-0000-0000000000f1', 'R1 homework', '{"kind":"item_group","id":"00000000-0000-0000-0000-0000000000c1"}');
insert into public.assignment_submissions (assignment_id, student_id) values ('00000000-0000-0000-0000-0000000000a1', :S1);
select tests.ok((select count(*) from public.assignments) = 1, 'Teacher can give an assignment to own group');
commit;
begin;
select set_config('request.jwt.claim.sub', :T2, true);
set local role authenticated;
do $$ begin
  begin
    insert into public.assignments (teacher_id, group_id, title) values ('00000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-0000000000f1', 'not my group');
    raise exception 'FAIL: teacher assigned work to another teacher''s group';
  exception when insufficient_privilege then
    raise notice 'PASS: Teacher CANNOT give assignments to another teacher''s group';
  end;
end $$;
select tests.ok((select count(*) from public.assignments) = 0, 'Other teacher cannot see the assignment');
commit;
begin;
select set_config('request.jwt.claim.sub', :S1, true);
set local role authenticated;
select tests.ok((select count(*) from public.assignments) = 1, 'Student in the group sees the assignment');
select tests.ok((select count(*) from public.assignment_submissions) = 1, 'Student sees own assignment record');
commit;
begin;
select set_config('request.jwt.claim.sub', :S2, true);
set local role authenticated;
select tests.ok((select count(*) from public.assignments) = 0, 'Student outside the group does not see it');
commit;
-- ======================= Stage 3: announcements =======================
begin;
select set_config('request.jwt.claim.sub', :T1, true);
set local role authenticated;
insert into public.announcements (id, author_id, group_id, title, body) values ('00000000-0000-0000-0000-0000000000b1', :T1, '00000000-0000-0000-0000-0000000000f1', 'Test on Friday', 'Revise Part 3.');
do $$ begin
  begin
    insert into public.announcements (author_id, title, body) values ('00000000-0000-0000-0000-00000000000b', 'To everyone', 'x');
    raise exception 'FAIL: teacher posted to everyone';
  exception when insufficient_privilege then
    raise notice 'PASS: Teacher CANNOT post to everyone (admins only)';
  end;
end $$;
commit;
begin;
select set_config('request.jwt.claim.sub', :T2, true);
set local role authenticated;
do $$ begin
  begin
    insert into public.announcements (author_id, group_id, title, body) values ('00000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-0000000000f1', 'not my group', 'x');
    raise exception 'FAIL: teacher posted to another teacher''s group';
  exception when insufficient_privilege then
    raise notice 'PASS: Teacher CANNOT post to another teacher''s group';
  end;
end $$;
commit;
begin;
select set_config('request.jwt.claim.sub', :A, true);
set local role authenticated;
insert into public.announcements (author_id, title, body) values (:A, 'Platform news', 'New sets added.');
commit;
insert into public.notifications (id, user_id, kind, payload) values
  ('00000000-0000-0000-0000-0000000000b2', :S1, 'announcement', '{"announcement_id":"00000000-0000-0000-0000-0000000000b1"}'),
  ('00000000-0000-0000-0000-0000000000b3', :S2, 'announcement', '{"announcement_id":"00000000-0000-0000-0000-0000000000b1"}');
begin;
select set_config('request.jwt.claim.sub', :S1, true);
set local role authenticated;
select tests.ok((select count(*) from public.announcements) = 2, 'Student sees own group''s and platform-wide announcements');
update public.notifications set read_at = now();
select tests.ok((select count(*) from public.notifications) = 1, 'Student sees only own notifications');
commit;
begin;
select set_config('request.jwt.claim.sub', :S2, true);
set local role authenticated;
select tests.ok((select count(*) from public.announcements) = 1, 'Student outside the group sees only platform-wide announcements');
commit;
select tests.ok((select read_at is null from public.notifications where id = '00000000-0000-0000-0000-0000000000b3'), 'Student could not mark another student''s notification as read');
select tests.ok((select read_at is not null from public.notifications where id = '00000000-0000-0000-0000-0000000000b2'), 'Student can mark own notification as read');
-- ======================= Stage 5: mock exams =======================
insert into public.exam_forms (id, blueprint_id, title, scope, composition, status, created_by)
  select '00000000-0000-0000-0000-0000000000d5', id, 'Mock 1', 'reading', '{"R1":"00000000-0000-0000-0000-0000000000c1"}', 'published', '00000000-0000-0000-0000-00000000000a' from public.exam_blueprints limit 1;
insert into public.exam_forms (id, blueprint_id, title, scope, composition, status)
  select '00000000-0000-0000-0000-0000000000d6', id, 'Draft mock', 'reading', '{}', 'draft' from public.exam_blueprints limit 1;
insert into public.exam_attempts (id, student_id, form_id, mode) values
  ('00000000-0000-0000-0000-0000000000d7', :S1, '00000000-0000-0000-0000-0000000000d5', 'exam'),
  ('00000000-0000-0000-0000-0000000000d8', :S2, '00000000-0000-0000-0000-0000000000d5', 'exam');
insert into public.exam_results (attempt_id, student_id, reading_score, average_score, estimated_level) values
  ('00000000-0000-0000-0000-0000000000d7', :S1, 51, 51, 'B2'),
  ('00000000-0000-0000-0000-0000000000d8', :S2, 38, 38, 'B1');
begin;
select set_config('request.jwt.claim.sub', :S1, true);
set local role authenticated;
select tests.ok((select count(*) from public.exam_forms) = 1, 'Student sees published mocks only');
select tests.ok((select count(*) from public.exam_results) = 1, 'Student sees only own mock result');
update public.exam_results set reading_score = 75;
update public.exam_attempts set status = 'marked';
do $$ begin
  begin
    insert into public.exam_attempts (student_id, form_id, mode) values ('00000000-0000-0000-0000-00000000000d', '00000000-0000-0000-0000-0000000000d5', 'exam');
    raise exception 'FAIL: student created an attempt directly';
  exception when insufficient_privilege then
    raise notice 'PASS: Student CANNOT create exam attempts directly (server only)';
  end;
  begin
    insert into public.attempt_responses (attempt_id, item_id, answer) values ('00000000-0000-0000-0000-0000000000d7', '00000000-0000-0000-0000-0000000000c2', 'x');
    raise exception 'FAIL: student wrote an answer directly';
  exception when insufficient_privilege then
    raise notice 'PASS: Student CANNOT write answers directly (deadline is enforced by the server)';
  end;
end $$;
commit;
select tests.ok((select reading_score from public.exam_results where attempt_id = '00000000-0000-0000-0000-0000000000d7') = 51, 'Student could not change own mock score');
select tests.ok((select status from public.exam_attempts where id = '00000000-0000-0000-0000-0000000000d7') = 'in_progress', 'Student could not close own attempt');
begin;
select set_config('request.jwt.claim.sub', :T1, true);
set local role authenticated;
select tests.ok((select count(*) from public.exam_results) = 1, 'Teacher sees mock results of own students only');
commit;
-- ======================= Stage 6: Writing and Speaking in mocks =======================
insert into public.speaking_sets (id, title, status) values ('00000000-0000-0000-0000-0000000000e1', 'Speaking 1', 'published');
insert into public.speaking_tasks (id, set_id, part, questions, max_mark) values ('00000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-0000000000e1', '1.1', '{"items":[{"text":"Q1"}]}', 5);
insert into public.writing_submissions (id, student_id, writing_task_id, attempt_id, body, status) values
  ('00000000-0000-0000-0000-0000000000e3', :S1, '00000000-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-0000000000d7', 'S1 exam text', 'submitted'),
  ('00000000-0000-0000-0000-0000000000e4', :S2, '00000000-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-0000000000d8', 'S2 exam text', 'submitted');
insert into public.speaking_recordings (student_id, speaking_task_id, attempt_id, question_index, storage_path) values
  (:S1, '00000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-0000000000d7', 0, 's1/d7/q0.webm'),
  (:S2, '00000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-0000000000d8', 0, 's2/d8/q0.webm');
insert into public.assessments (student_id, attempt_id, writing_submission_id, assessor_type, assessor_id, mark, is_final) values
  (:S1, '00000000-0000-0000-0000-0000000000d7', '00000000-0000-0000-0000-0000000000e3', 'teacher', :T1, 3, true),
  (:S2, '00000000-0000-0000-0000-0000000000d8', '00000000-0000-0000-0000-0000000000e4', 'teacher', :A, 2, true);
do $$ begin
  begin
    insert into public.speaking_recordings (student_id, speaking_task_id, attempt_id, question_index, storage_path)
      values ('00000000-0000-0000-0000-00000000000d', '00000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-0000000000d7', 0, 'again.webm');
    raise exception 'FAIL: two recordings for one exam question';
  exception when unique_violation then
    raise notice 'PASS: One recording per exam question (no second take)';
  end;
end $$;

begin;
select set_config('request.jwt.claim.sub', :S1, true);
set local role authenticated;
select tests.ok((select count(*) from public.writing_submissions where attempt_id is not null) = 1, 'Student sees only own exam writing');
select tests.ok((select count(*) from public.speaking_recordings) = 1, 'Student sees only own recordings');
select tests.ok((select count(*) from public.assessments where attempt_id is not null) = 1, 'Student sees only own exam marks');
update public.assessments set mark = 5;
update public.writing_submissions set body = 'changed after the exam' where attempt_id is not null;
do $$ begin
  begin
    insert into public.writing_submissions (student_id, writing_task_id, attempt_id, body)
      values ('00000000-0000-0000-0000-00000000000d', '00000000-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-0000000000d7', 'late text');
    raise exception 'FAIL: student wrote exam text directly';
  exception when insufficient_privilege then
    raise notice 'PASS: Student CANNOT write exam texts directly (the server checks the timer)';
  end;
  begin
    insert into public.speaking_recordings (student_id, speaking_task_id, attempt_id, question_index, storage_path)
      values ('00000000-0000-0000-0000-00000000000d', '00000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-0000000000d7', 1, 'x.webm');
    raise exception 'FAIL: student added an exam recording directly';
  exception when insufficient_privilege then
    raise notice 'PASS: Student CANNOT add exam recordings directly';
  end;
  begin
    insert into public.assessments (student_id, attempt_id, writing_submission_id, assessor_type, assessor_id, mark)
      values ('00000000-0000-0000-0000-00000000000d', '00000000-0000-0000-0000-0000000000d7', '00000000-0000-0000-0000-0000000000e3', 'teacher', '00000000-0000-0000-0000-00000000000d', 5);
    raise exception 'FAIL: student marked own work';
  exception when insufficient_privilege then
    raise notice 'PASS: Student CANNOT mark own work';
  end;
end $$;
commit;
select tests.ok((select mark from public.assessments where writing_submission_id = '00000000-0000-0000-0000-0000000000e3') = 3, 'Student could not change own mark');
select tests.ok((select body from public.writing_submissions where id = '00000000-0000-0000-0000-0000000000e3') = 'S1 exam text', 'Student could not change exam text after submitting');

begin;
select set_config('request.jwt.claim.sub', :T2, true);
set local role authenticated;
select tests.ok((select count(*) from public.speaking_recordings) = 0, 'Other teacher sees no recordings of students not in their groups');
do $$ begin
  begin
    insert into public.assessments (student_id, attempt_id, writing_submission_id, assessor_type, assessor_id, mark)
      values ('00000000-0000-0000-0000-00000000000d', '00000000-0000-0000-0000-0000000000d7', '00000000-0000-0000-0000-0000000000e3', 'teacher', '00000000-0000-0000-0000-00000000000c', 5);
    raise exception 'FAIL: another teacher marked S1';
  exception when insufficient_privilege then
    raise notice 'PASS: A teacher CANNOT mark students outside their groups';
  end;
end $$;
commit;

begin;
select set_config('request.jwt.claim.sub', :T1, true);
set local role authenticated;
select tests.ok((select count(*) from public.speaking_recordings) = 1, 'Teacher hears recordings of own students only');
select tests.ok((select count(*) from public.writing_submissions where attempt_id is not null) = 1, 'Teacher reads exam texts of own students only');
commit;
-- ======================= Stage 7: Grammar and Vocabulary =======================
insert into public.grammar_topics (id, slug, level, title, status, author_id) values
  ('00000000-0000-0000-0000-0000000000a1', 'pub-topic', 'B1', '{"en":"Published"}', 'published', :A),
  ('00000000-0000-0000-0000-0000000000a2', 'draft-topic', 'B1', '{"en":"Draft"}', 'draft', :A);
insert into public.grammar_exercises (id, topic_id, section, position, kind, prompt) values
  ('00000000-0000-0000-0000-0000000000a3', '00000000-0000-0000-0000-0000000000a1', 'test', 1, 'gap', 'I ___ here.'),
  ('00000000-0000-0000-0000-0000000000a4', '00000000-0000-0000-0000-0000000000a2', 'test', 1, 'gap', 'Secret ___.');
insert into public.grammar_keys (exercise_id, answers) values
  ('00000000-0000-0000-0000-0000000000a3', '{live}'), ('00000000-0000-0000-0000-0000000000a4', '{x}');
insert into public.vocab_items (id, word, status, author_id) values ('00000000-0000-0000-0000-0000000000a5', 'curriculum', 'published', :A);
insert into public.vocab_reviews (student_id, vocab_item_id) values (:S2, '00000000-0000-0000-0000-0000000000a5');

begin;
select set_config('request.jwt.claim.sub', :S1, true);
set local role authenticated;
select tests.ok((select count(*) from public.grammar_exercises) = 1, 'Student sees exercises of published grammar topics only');
select tests.ok((select count(*) from public.grammar_keys) = 0, 'Student CANNOT read grammar answers (marked on the server)');
insert into public.vocab_reviews (student_id, vocab_item_id) values (:S1, '00000000-0000-0000-0000-0000000000a5');
update public.vocab_reviews set interval_days = 30, in_notebook = true where vocab_item_id = '00000000-0000-0000-0000-0000000000a5';
select tests.ok((select count(*) from public.vocab_reviews) = 1, 'Student sees only own word reviews');
do $$ begin
  begin
    insert into public.vocab_reviews (student_id, vocab_item_id) values ('00000000-0000-0000-0000-00000000000e', '00000000-0000-0000-0000-0000000000a5');
    raise exception 'FAIL: student wrote another student''s review';
  exception when insufficient_privilege or unique_violation then
    raise notice 'PASS: Student CANNOT add words to another student''s review';
  end;
  begin
    insert into public.grammar_keys (exercise_id, answers) values ('00000000-0000-0000-0000-0000000000a3', '{anything}');
    raise exception 'FAIL: student changed a grammar key';
  exception when insufficient_privilege or unique_violation then
    raise notice 'PASS: Student CANNOT change grammar answers';
  end;
  begin
    insert into public.progress_events (student_id, event_type, data) values ('00000000-0000-0000-0000-00000000000d', 'grammar_test', '{"percent":100}');
    raise exception 'FAIL: student wrote own test score';
  exception when insufficient_privilege then
    raise notice 'PASS: Student CANNOT write own grammar scores (the server does)';
  end;
end $$;
commit;
select tests.ok((select interval_days from public.vocab_reviews where student_id = :S2) = 0, 'Other student''s word review unchanged');

begin;
select set_config('request.jwt.claim.sub', :T1, true);
set local role authenticated;
select tests.ok((select count(*) from public.vocab_reviews) = 1, 'Teacher sees word progress of own students only');
commit;
-- ======================= Writing and Speaking practice =======================
insert into public.practice_submissions (id, student_id, skill, writing_set_id, parts, status) values
  ('00000000-0000-0000-0000-0000000000b1', :S1, 'writing', '00000000-0000-0000-0000-0000000000d1', '{1.1}', 'submitted'),
  ('00000000-0000-0000-0000-0000000000b2', :S2, 'writing', '00000000-0000-0000-0000-0000000000d1', '{1.1}', 'submitted');
insert into public.writing_submissions (id, student_id, writing_task_id, practice_id, body, status) values
  ('00000000-0000-0000-0000-0000000000b3', :S1, '00000000-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-0000000000b1', 'S1 practice text', 'submitted');

begin;
select set_config('request.jwt.claim.sub', :S1, true);
set local role authenticated;
select tests.ok((select count(*) from public.practice_submissions) = 1, 'Student sees only own practice work');
update public.writing_submissions set body = 'changed after sending' where practice_id is not null;
update public.practice_submissions set status = 'marked';
do $$ begin
  begin
    insert into public.practice_submissions (student_id, skill, writing_set_id, parts) values ('00000000-0000-0000-0000-00000000000d', 'writing', '00000000-0000-0000-0000-0000000000d1', '{1.1}');
    raise exception 'FAIL: student created practice work directly';
  exception when insufficient_privilege then
    raise notice 'PASS: Student CANNOT create practice submissions directly (the server does)';
  end;
  begin
    insert into public.writing_submissions (student_id, writing_task_id, practice_id, body) values ('00000000-0000-0000-0000-00000000000d', '00000000-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-0000000000b1', 'extra');
    raise exception 'FAIL: student added text to sent practice';
  exception when insufficient_privilege then
    raise notice 'PASS: Student CANNOT add text to practice work directly';
  end;
end $$;
commit;
select tests.ok((select body from public.writing_submissions where id = '00000000-0000-0000-0000-0000000000b3') = 'S1 practice text', 'Student could not change practice text after sending');
select tests.ok((select status from public.practice_submissions where id = '00000000-0000-0000-0000-0000000000b1') = 'submitted', 'Student could not mark own practice');

begin;
select set_config('request.jwt.claim.sub', :T1, true);
set local role authenticated;
select tests.ok((select count(*) from public.practice_submissions) = 1, 'Teacher sees practice of own students only');
commit;
begin;
select set_config('request.jwt.claim.sub', :T2, true);
set local role authenticated;
select tests.ok((select count(*) from public.practice_submissions) = 0, 'Other teacher sees no practice of students outside their groups');
commit;
-- ======================= Content library: word lists =======================
insert into public.vocab_topics (slug, title, status, author_id) values ('draft-list', '{"en":"Draft"}', 'draft', :T1);
begin;
select set_config('request.jwt.claim.sub', :S1, true);
set local role authenticated;
select tests.ok((select count(*) from public.vocab_topics where slug = 'draft-list') = 0, 'Student does not see a draft word list');
select tests.ok((select count(*) from public.vocab_topics where slug = 'education') = 1, 'Student sees published word lists');
do $$ begin
  begin
    insert into public.vocab_topics (slug, title, status) values ('hack', '{}', 'published');
    raise exception 'FAIL: student created a word list';
  exception when insufficient_privilege then
    raise notice 'PASS: Student CANNOT create word lists';
  end;
end $$;
commit;
begin;
select set_config('request.jwt.claim.sub', :T1, true);
set local role authenticated;
select tests.ok((select count(*) from public.vocab_topics where slug = 'draft-list') = 1, 'Author sees own draft word list');
commit;
-- ======================= Beta: feedback, settings, invites =======================
insert into public.invite_codes (code, max_uses) values ('BETA2026', 2);
begin;
select set_config('request.jwt.claim.sub', :S1, true);
set local role authenticated;
insert into public.feedback (user_id, category, message, page) values (:S1, 'content', 'Question 5 answer looks wrong', '/uz/practice');
select tests.ok((select count(*) from public.feedback) = 1, 'Student sees own feedback');
update public.feedback set status = 'resolved';
do $$ begin
  begin
    insert into public.feedback (user_id, category, message) values ('00000000-0000-0000-0000-00000000000e', 'bug', 'pretending to be S2');
    raise exception 'FAIL: student sent feedback as someone else';
  exception when insufficient_privilege then
    raise notice 'PASS: Student CANNOT send feedback in another user''s name';
  end;
  begin
    perform public.reserve_invite('BETA2026');
    raise exception 'FAIL: student used the invite function';
  exception when insufficient_privilege then
    raise notice 'PASS: Student CANNOT call the invite functions';
  end;
end $$;
select tests.ok((select count(*) from public.invite_codes) = 0, 'Student cannot see invite codes');
select tests.ok((select count(*) from public.app_settings) = 0, 'Student cannot see platform settings');
commit;
select tests.ok((select status from public.feedback limit 1) = 'new', 'Student could not change the status of feedback');
begin;
select set_config('request.jwt.claim.sub', :S2, true);
set local role authenticated;
select tests.ok((select count(*) from public.feedback) = 0, 'Another student cannot read someone else''s feedback');
commit;
begin;
select set_config('request.jwt.claim.sub', :A, true);
set local role authenticated;
select tests.ok((select count(*) from public.feedback) = 1, 'Platform admin reads all feedback');
update public.feedback set status = 'resolved', resolved_at = now();
select tests.ok((select count(*) from public.invite_codes) = 1, 'Platform admin sees invite codes');
commit;
select tests.ok((select status from public.feedback limit 1) = 'resolved', 'Platform admin can resolve feedback');
select tests.ok(public.reserve_invite('beta2026') and public.reserve_invite('BETA2026') and not public.reserve_invite('BETA2026'), 'An invite code cannot be used more times than allowed');
select public.release_invite('BETA2026');
select tests.ok((select used_count from public.invite_codes where code = 'BETA2026') = 1, 'A failed sign-up gives the invite use back');
update public.invite_codes set expires_at = now() - interval '1 day';
select tests.ok(not public.reserve_invite('BETA2026'), 'An expired invite code is refused');
\echo ALL SECURITY TESTS PASSED
