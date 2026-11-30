-- MES Institute web platform · migration 6
-- Split the catalogue read policies so the anon branch never calls staff helpers
-- (anon has no EXECUTE on private.is_staff()).
drop policy "read active pricing" on public.course_pricing;
create policy "public read active pricing" on public.course_pricing for select to anon
  using (is_active and course_id in (select c.id from public.courses c where c.status = 'published'));
create policy "members read active pricing" on public.course_pricing for select to authenticated
  using ((is_active and course_id in (select c.id from public.courses c where c.status = 'published'))
         or (select private.is_staff()));

drop policy "read active eligibility rules" on public.course_eligibility_rules;
create policy "public read active eligibility rules" on public.course_eligibility_rules for select to anon
  using (is_active);
create policy "members read eligibility rules" on public.course_eligibility_rules for select to authenticated
  using (is_active or (select private.is_staff()));
