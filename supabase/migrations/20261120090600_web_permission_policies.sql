-- MES Institute web platform · migration 7
-- Applied 2026-11-20 (proposed during the admin-panel work). Additive, permissive policies only.
-- Why: these existing tables only honour the legacy helper private.can_manage_academics()
-- (super_admin/admin/office_manager/senior_manager). Without these, permissions granted in
-- Admin → Settings → Roles & permissions (e.g. lessons.manage for Instructors) do not take
-- effect for the actions below, and the admin UI reports "you don't have permission".

-- Lessons / materials (lessons.manage)
create policy "lessons.manage delete lessons" on public.lessons for delete to authenticated
  using ((select private.has_permission('lessons.manage')));
create policy "lessons.manage insert materials" on public.materials for insert to authenticated
  with check ((select private.has_permission('lessons.manage')));
create policy "lessons.manage update materials" on public.materials for update to authenticated
  using ((select private.has_permission('lessons.manage'))) with check ((select private.has_permission('lessons.manage')));
create policy "lessons.manage delete materials" on public.materials for delete to authenticated
  using ((select private.has_permission('lessons.manage')));
create policy "materials: lessons.manage upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'materials' and (select private.has_permission('lessons.manage')));
create policy "materials: lessons.manage delete" on storage.objects for delete to authenticated
  using (bucket_id = 'materials' and (select private.has_permission('lessons.manage')));

-- Live classes (live_classes.manage)
create policy "live_classes.manage delete sessions" on public.cohort_sessions for delete to authenticated
  using ((select private.has_permission('live_classes.manage')));

-- Batches (batches.manage)
create policy "batches.manage insert cohorts" on public.cohorts for insert to authenticated
  with check ((select private.has_permission('batches.manage')));
create policy "batches.manage update cohorts" on public.cohorts for update to authenticated
  using ((select private.has_permission('batches.manage'))) with check ((select private.has_permission('batches.manage')));
create policy "batches.manage delete cohorts" on public.cohorts for delete to authenticated
  using ((select private.has_permission('batches.manage')));

-- Enrolment status changes (enrolments.manage)
create policy "enrolments.manage update enrolments" on public.enrolments for update to authenticated
  using ((select private.has_permission('enrolments.manage'))) with check ((select private.has_permission('enrolments.manage')));

-- Courses and modules (courses.manage)
create policy "courses.manage insert courses" on public.courses for insert to authenticated
  with check ((select private.has_permission('courses.manage')));
create policy "courses.manage update courses" on public.courses for update to authenticated
  using ((select private.has_permission('courses.manage'))) with check ((select private.has_permission('courses.manage')));
create policy "courses.manage insert modules" on public.course_modules for insert to authenticated
  with check ((select private.has_permission('courses.manage')));
create policy "courses.manage update modules" on public.course_modules for update to authenticated
  using ((select private.has_permission('courses.manage'))) with check ((select private.has_permission('courses.manage')));
create policy "courses.manage delete modules" on public.course_modules for delete to authenticated
  using ((select private.has_permission('courses.manage')));

-- Student access grants (students.manage). Insert must still record the granting staff member.
create policy "students.manage grant course access" on public.course_access for insert to authenticated
  with check ((select private.has_permission('students.manage')) and granted_by = (select auth.uid()));
create policy "students.manage update course access" on public.course_access for update to authenticated
  using ((select private.has_permission('students.manage'))) with check ((select private.has_permission('students.manage')));

-- Note: move_module / move_lesson RPCs check private.can_manage_academics() internally; reordering
-- by Instructors would also need those functions to accept has_permission('courses.manage' /
-- 'lessons.manage'). Left unchanged here to avoid modifying existing functions.
