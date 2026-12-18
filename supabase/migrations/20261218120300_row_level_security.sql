-- CEFR75.uz — Migration 4: Row-Level Security (B6)
-- Rule of thumb:
--   * Students: only their own data.
--   * Teachers: students in their own groups (app.teaches_student).
--   * School admins: users in their organisation (app.school_admin_of).
--   * Platform admins: everything.
--   * Anything that decides a score, a timer, a payment or an account status is written
--     ONLY by server code (service_role bypasses RLS). Those tables get read policies only.

-- Enable RLS on every table in public
do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t.tablename);
  end loop;
end $$;

-- Helper: may the current user read a piece of content?
create or replace function app.can_read_content(p_status public.content_status, p_author uuid, p_org uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select app.is_platform_admin()
      or p_author = auth.uid()
      or (p_org is not null and app.is_org_admin(p_org))
      or (p_status = 'published' and (p_org is null or app.is_org_member(p_org)))
$$;

-- Helper: may the current user edit this content (author or admin), and is the status allowed?
-- Only platform admins may publish or archive; teachers may set draft / in_review.
create or replace function app.can_write_content(p_status public.content_status, p_author uuid, p_org uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select app.is_platform_admin()
      or (app.is_teacher()
          and p_author = auth.uid()
          and p_status in ('draft', 'in_review')
          and (p_org is null or app.is_org_member(p_org)))
$$;
grant execute on function app.can_read_content(public.content_status, uuid, uuid),
                          app.can_write_content(public.content_status, uuid, uuid)
  to authenticated, service_role;

-- =====================================================================
-- PEOPLE
-- =====================================================================
create policy profiles_select on public.profiles for select to authenticated
  using (app.can_view_student(id) or app.is_my_teacher(id)
         or (role in ('teacher', 'school_admin') and app.is_teacher()));
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid() or app.is_platform_admin())
  with check (id = auth.uid() or app.is_platform_admin());
-- (role/status changes are additionally blocked by trigger app.guard_profile_privileges)

create policy student_profiles_select on public.student_profiles for select to authenticated
  using (app.can_view_student(user_id));
create policy student_profiles_update on public.student_profiles for update to authenticated
  using (user_id = auth.uid() or app.is_platform_admin())
  with check (user_id = auth.uid() or app.is_platform_admin());

create policy teacher_profiles_select on public.teacher_profiles for select to authenticated
  using (true);  -- teacher bios are not private
create policy teacher_profiles_update on public.teacher_profiles for update to authenticated
  using (user_id = auth.uid() or app.is_platform_admin())
  with check (user_id = auth.uid() or app.is_platform_admin());
create policy teacher_profiles_admin_insert on public.teacher_profiles for insert to authenticated
  with check (app.is_platform_admin());

create policy organisations_select on public.organisations for select to authenticated
  using (app.is_org_member(id) or app.is_platform_admin());
create policy organisations_admin_all on public.organisations for all to authenticated
  using (app.is_platform_admin()) with check (app.is_platform_admin());
create policy organisations_org_admin_update on public.organisations for update to authenticated
  using (app.is_org_admin(id)) with check (app.is_org_admin(id));

create policy org_members_select on public.organisation_members for select to authenticated
  using (user_id = auth.uid() or app.is_org_admin(organisation_id) or app.is_platform_admin());
create policy org_members_manage on public.organisation_members for all to authenticated
  using (app.is_platform_admin() or (app.is_org_admin(organisation_id) and role_in_org <> 'school_admin'))
  with check (app.is_platform_admin() or (app.is_org_admin(organisation_id) and role_in_org <> 'school_admin'));

create policy groups_select on public.groups for select to authenticated
  using (teacher_id = auth.uid() or app.is_group_member(id) or app.is_platform_admin()
         or (organisation_id is not null and app.is_org_admin(organisation_id)));
create policy groups_insert on public.groups for insert to authenticated
  with check ((teacher_id = auth.uid() and app.is_teacher()) or app.is_platform_admin());
create policy groups_update on public.groups for update to authenticated
  using (teacher_id = auth.uid() or app.is_platform_admin())
  with check (teacher_id = auth.uid() or app.is_platform_admin());
create policy groups_delete on public.groups for delete to authenticated
  using (teacher_id = auth.uid() or app.is_platform_admin());

create policy group_members_select on public.group_members for select to authenticated
  using (student_id = auth.uid() or app.is_group_teacher(group_id) or app.is_platform_admin());
create policy group_members_manage on public.group_members for all to authenticated
  using (app.is_group_teacher(group_id) or app.is_platform_admin())
  with check (app.is_group_teacher(group_id) or app.is_platform_admin());

create policy guardian_consents_select on public.guardian_consents for select to authenticated
  using (student_id = auth.uid() or app.is_platform_admin());
-- writes: server only (token handling)

create policy consent_records_select on public.consent_records for select to authenticated
  using (user_id = auth.uid() or app.is_platform_admin());
create policy consent_records_insert on public.consent_records for insert to authenticated
  with check (user_id = auth.uid());

-- =====================================================================
-- CONTENT
-- =====================================================================
create policy media_select on public.media_assets for select to authenticated using (true);
create policy media_insert on public.media_assets for insert to authenticated
  with check (app.is_teacher() and uploaded_by = auth.uid());
create policy media_admin on public.media_assets for all to authenticated
  using (app.is_platform_admin()) with check (app.is_platform_admin());

-- Generic pattern for authored content tables
do $$
declare t text;
begin
  foreach t in array array['courses', 'item_groups', 'writing_sets', 'speaking_sets', 'exercises'] loop
    execute format($f$
      create policy %1$s_select on public.%1$s for select to authenticated
        using (app.can_read_content(status, author_id, organisation_id));
      create policy %1$s_insert on public.%1$s for insert to authenticated
        with check (app.can_write_content(status, author_id, organisation_id));
      create policy %1$s_update on public.%1$s for update to authenticated
        using (author_id = auth.uid() or app.is_platform_admin())
        with check (app.can_write_content(status, author_id, organisation_id));
      create policy %1$s_delete on public.%1$s for delete to authenticated
        using ((author_id = auth.uid() and status in ('draft', 'in_review')) or app.is_platform_admin());
    $f$, t);
  end loop;
  -- platform-wide content without an organisation column
  foreach t in array array['grammar_topics', 'vocab_items'] loop
    execute format($f$
      create policy %1$s_select on public.%1$s for select to authenticated
        using (app.can_read_content(status, author_id, null));
      create policy %1$s_insert on public.%1$s for insert to authenticated
        with check (app.can_write_content(status, author_id, null));
      create policy %1$s_update on public.%1$s for update to authenticated
        using (author_id = auth.uid() or app.is_platform_admin())
        with check (app.can_write_content(status, author_id, null));
      create policy %1$s_delete on public.%1$s for delete to authenticated
        using ((author_id = auth.uid() and status in ('draft', 'in_review')) or app.is_platform_admin());
    $f$, t);
  end loop;
end $$;

-- Child tables follow their parent's visibility and edit rights
create or replace function app.can_read_course(p_course uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.courses c where c.id = p_course
                 and app.can_read_content(c.status, c.author_id, c.organisation_id))
$$;
create or replace function app.can_edit_course(p_course uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.courses c where c.id = p_course
                 and (app.is_platform_admin() or (c.author_id = auth.uid() and c.status in ('draft', 'in_review'))))
$$;
create or replace function app.can_read_group(p_group uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.item_groups g where g.id = p_group
                 and app.can_read_content(g.status, g.author_id, g.organisation_id))
$$;
create or replace function app.can_edit_group(p_group uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.item_groups g where g.id = p_group
                 and (app.is_platform_admin() or (g.author_id = auth.uid() and g.status in ('draft', 'in_review'))))
$$;
create or replace function app.can_read_writing_set(p_set uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.writing_sets s where s.id = p_set
                 and app.can_read_content(s.status, s.author_id, s.organisation_id))
$$;
create or replace function app.can_edit_writing_set(p_set uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.writing_sets s where s.id = p_set
                 and (app.is_platform_admin() or (s.author_id = auth.uid() and s.status in ('draft', 'in_review'))))
$$;
create or replace function app.can_read_speaking_set(p_set uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.speaking_sets s where s.id = p_set
                 and app.can_read_content(s.status, s.author_id, s.organisation_id))
$$;
create or replace function app.can_edit_speaking_set(p_set uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.speaking_sets s where s.id = p_set
                 and (app.is_platform_admin() or (s.author_id = auth.uid() and s.status in ('draft', 'in_review'))))
$$;
grant execute on all functions in schema app to authenticated, service_role;

create policy units_select on public.units for select to authenticated using (app.can_read_course(course_id));
create policy units_write  on public.units for all to authenticated
  using (app.can_edit_course(course_id)) with check (app.can_edit_course(course_id));

create policy lessons_select on public.lessons for select to authenticated
  using (exists (select 1 from public.units u where u.id = unit_id and app.can_read_course(u.course_id)));
create policy lessons_write on public.lessons for all to authenticated
  using (exists (select 1 from public.units u where u.id = unit_id and app.can_edit_course(u.course_id)))
  with check (exists (select 1 from public.units u where u.id = unit_id and app.can_edit_course(u.course_id)));

create policy items_select on public.items for select to authenticated using (app.can_read_group(group_id));
create policy items_write on public.items for all to authenticated
  using (app.can_edit_group(group_id)) with check (app.can_edit_group(group_id));

-- ANSWER KEYS: teachers and admins only — never students (B6.3)
create policy item_keys_select on public.item_keys for select to authenticated
  using (app.is_teacher() and exists (select 1 from public.items i where i.id = item_id
                                      and app.can_read_group(i.group_id)));
create policy item_keys_write on public.item_keys for all to authenticated
  using (exists (select 1 from public.items i where i.id = item_id and app.can_edit_group(i.group_id)))
  with check (exists (select 1 from public.items i where i.id = item_id and app.can_edit_group(i.group_id)));

create policy writing_tasks_select on public.writing_tasks for select to authenticated
  using (app.can_read_writing_set(set_id));
create policy writing_tasks_write on public.writing_tasks for all to authenticated
  using (app.can_edit_writing_set(set_id)) with check (app.can_edit_writing_set(set_id));

create policy speaking_tasks_select on public.speaking_tasks for select to authenticated
  using (app.can_read_speaking_set(set_id));
create policy speaking_tasks_write on public.speaking_tasks for all to authenticated
  using (app.can_edit_speaking_set(set_id)) with check (app.can_edit_speaking_set(set_id));

-- =====================================================================
-- EXAMS & SCORING (writes by server only)
-- =====================================================================
create policy blueprints_select on public.exam_blueprints for select to authenticated using (true);
create policy blueprints_admin on public.exam_blueprints for all to authenticated
  using (app.is_platform_admin()) with check (app.is_platform_admin());

create policy exam_forms_select on public.exam_forms for select to authenticated
  using (status = 'published' or created_by = auth.uid() or app.is_platform_admin());
create policy exam_forms_admin on public.exam_forms for all to authenticated
  using (app.is_platform_admin()) with check (app.is_platform_admin());

create policy attempts_select on public.exam_attempts for select to authenticated
  using (app.can_view_student(student_id));

create policy responses_select on public.attempt_responses for select to authenticated
  using (exists (select 1 from public.exam_attempts a where a.id = attempt_id
                 and app.can_view_student(a.student_id)));

create policy play_log_select on public.audio_play_log for select to authenticated
  using (exists (select 1 from public.exam_attempts a where a.id = attempt_id
                 and app.can_view_student(a.student_id)));

create policy conversion_select on public.score_conversion_tables for select to authenticated using (true);
create policy conversion_admin on public.score_conversion_tables for all to authenticated
  using (app.is_platform_admin()) with check (app.is_platform_admin());

create policy results_select on public.exam_results for select to authenticated
  using (app.can_view_student(student_id));

create policy exercise_attempts_select on public.exercise_attempts for select to authenticated
  using (app.can_view_student(student_id));

-- =====================================================================
-- WRITING & SPEAKING WORK
-- =====================================================================
create policy writing_sub_select on public.writing_submissions for select to authenticated
  using (app.can_view_student(student_id));
create policy writing_sub_insert on public.writing_submissions for insert to authenticated
  with check (student_id = auth.uid() and status = 'draft' and attempt_id is null);
-- students may edit their own drafts and submit them; marking statuses are set by teacher/server
create policy writing_sub_update on public.writing_submissions for update to authenticated
  using (student_id = auth.uid() and status = 'draft' and attempt_id is null)
  with check (student_id = auth.uid() and status in ('draft', 'submitted') and attempt_id is null);

create policy recordings_select on public.speaking_recordings for select to authenticated
  using (app.can_view_student(student_id));
create policy recordings_insert on public.speaking_recordings for insert to authenticated
  with check (student_id = auth.uid() and attempt_id is null);

create policy assessments_select on public.assessments for select to authenticated
  using (app.can_view_student(student_id));
create policy assessments_teacher_insert on public.assessments for insert to authenticated
  with check (assessor_type = 'teacher' and assessor_id = auth.uid()
              and (app.teaches_student(student_id) or app.is_platform_admin()));
create policy assessments_teacher_update on public.assessments for update to authenticated
  using (assessor_type = 'teacher' and assessor_id = auth.uid())
  with check (assessor_type = 'teacher' and assessor_id = auth.uid()
              and (app.teaches_student(student_id) or app.is_platform_admin()));

-- =====================================================================
-- ASSIGNMENTS
-- =====================================================================
create policy assignments_select on public.assignments for select to authenticated
  using (teacher_id = auth.uid() or app.is_group_member(group_id) or app.is_platform_admin());
create policy assignments_write on public.assignments for all to authenticated
  using ((teacher_id = auth.uid() and app.is_group_teacher(group_id)) or app.is_platform_admin())
  with check ((teacher_id = auth.uid() and app.is_group_teacher(group_id)) or app.is_platform_admin());

create or replace function app.is_assignment_teacher(p_assignment uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.assignments a where a.id = p_assignment and a.teacher_id = auth.uid())
$$;
grant execute on function app.is_assignment_teacher(uuid) to authenticated, service_role;

create policy asub_select on public.assignment_submissions for select to authenticated
  using (student_id = auth.uid() or app.is_assignment_teacher(assignment_id) or app.is_platform_admin());
create policy asub_student_update on public.assignment_submissions for update to authenticated
  using (student_id = auth.uid() and status in ('assigned', 'returned'))
  with check (student_id = auth.uid() and status in ('assigned', 'submitted', 'returned') and mark is null);
create policy asub_teacher_write on public.assignment_submissions for all to authenticated
  using (app.is_assignment_teacher(assignment_id) or app.is_platform_admin())
  with check (app.is_assignment_teacher(assignment_id) or app.is_platform_admin());

-- =====================================================================
-- PROGRESS & ENGAGEMENT
-- =====================================================================
create policy progress_select on public.progress_events for select to authenticated
  using (app.can_view_student(student_id));

create policy vocab_reviews_own on public.vocab_reviews for all to authenticated
  using (student_id = auth.uid()) with check (student_id = auth.uid());
create policy vocab_reviews_teacher on public.vocab_reviews for select to authenticated
  using (app.can_view_student(student_id));

create policy achievements_select on public.achievements for select to authenticated using (true);
create policy achievements_admin on public.achievements for all to authenticated
  using (app.is_platform_admin()) with check (app.is_platform_admin());
create policy user_achievements_select on public.user_achievements for select to authenticated
  using (app.can_view_student(user_id));
create policy streaks_select on public.streaks for select to authenticated
  using (app.can_view_student(user_id));
create policy points_select on public.points_ledger for select to authenticated
  using (app.can_view_student(user_id));
create policy certificates_select on public.certificates for select to authenticated
  using (app.can_view_student(user_id));

-- =====================================================================
-- COMMUNICATION
-- =====================================================================
create policy notifications_select on public.notifications for select to authenticated
  using (user_id = auth.uid());
create policy notifications_mark_read on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy announcements_select on public.announcements for select to authenticated
  using (author_id = auth.uid() or app.is_platform_admin()
         or (group_id is not null and (app.is_group_member(group_id) or app.is_group_teacher(group_id)))
         or (group_id is null and organisation_id is not null and app.is_org_member(organisation_id))
         or (group_id is null and organisation_id is null));
create policy announcements_insert on public.announcements for insert to authenticated
  with check (author_id = auth.uid() and (
      app.is_platform_admin()
      or (group_id is not null and app.is_group_teacher(group_id))
      or (group_id is null and organisation_id is not null and app.is_org_admin(organisation_id))));
create policy announcements_delete on public.announcements for delete to authenticated
  using (author_id = auth.uid() or app.is_platform_admin());

-- Messages only between a student and their teacher (either direction), or with an admin
create policy messages_select on public.messages for select to authenticated
  using (sender_id = auth.uid() or recipient_id = auth.uid() or app.is_platform_admin());
create policy messages_insert on public.messages for insert to authenticated
  with check (sender_id = auth.uid() and (
      app.is_platform_admin()
      or app.teaches_student(recipient_id)
      or app.is_my_teacher(recipient_id)
      or exists (select 1 from public.profiles p where p.id = recipient_id and p.role = 'platform_admin')));
create policy messages_mark_read on public.messages for update to authenticated
  using (recipient_id = auth.uid()) with check (recipient_id = auth.uid());

-- =====================================================================
-- BUSINESS & CONTROL
-- =====================================================================
create policy plans_select on public.plans for select to anon, authenticated using (is_active);
create policy plans_admin on public.plans for all to authenticated
  using (app.is_platform_admin()) with check (app.is_platform_admin());

create policy subscriptions_select on public.subscriptions for select to authenticated
  using (user_id = auth.uid() or app.is_platform_admin()
         or (organisation_id is not null and app.is_org_admin(organisation_id)));
create policy payments_select on public.payments for select to authenticated
  using (user_id = auth.uid() or app.is_platform_admin()
         or (organisation_id is not null and app.is_org_admin(organisation_id)));

create policy ai_usage_select on public.ai_usage for select to authenticated
  using (user_id = auth.uid() or app.is_platform_admin());
create policy audit_select on public.audit_log for select to authenticated
  using (app.is_platform_admin());
-- jobs: no policies → server only.

-- Anonymous visitors get nothing except active plans (pricing page).
revoke all on all tables in schema public from anon;
grant select on public.plans to anon;
