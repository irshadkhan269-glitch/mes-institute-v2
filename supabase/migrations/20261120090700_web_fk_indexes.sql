-- MES Institute web platform · migration 8
-- Covering indexes for foreign keys on the new tables (performance advisor 0001).
create index if not exists assessments_created_by_idx on public.assessments(created_by);
create index if not exists assessments_module_idx on public.assessments(module_id);
create index if not exists certificates_course_idx on public.certificates(course_id);
create index if not exists certificates_issued_by_idx on public.certificates(issued_by);
create index if not exists eligibility_requests_reviewed_by_idx on public.eligibility_requests(reviewed_by);
create index if not exists eligibility_requests_student_idx on public.eligibility_requests(student_id);
create index if not exists feature_flags_updated_by_idx on public.feature_flags(updated_by);
create index if not exists orders_course_idx on public.orders(course_id);
create index if not exists orders_pricing_idx on public.orders(pricing_id);
create index if not exists refunds_requested_by_idx on public.refunds(requested_by);
create index if not exists role_permissions_granted_by_idx on public.role_permissions(granted_by);
create index if not exists user_roles_granted_by_idx on public.user_roles(granted_by);
