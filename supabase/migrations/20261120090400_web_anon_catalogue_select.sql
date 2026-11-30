-- MES Institute web platform · migration 5
-- Public catalogue: table-level SELECT for anon on catalogue tables only.
-- Row visibility is still limited by RLS: published courses, their modules, and open batches.
grant select on public.courses, public.course_modules, public.cohorts to anon;
