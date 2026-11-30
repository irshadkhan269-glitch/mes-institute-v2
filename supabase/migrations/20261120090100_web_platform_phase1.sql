-- MES Institute web platform · migration 2 of 4
-- ADDITIVE ONLY. Builds on the existing CRM + LMS schema (profiles, students, courses,
-- course_modules, lessons, cohorts, cohort_sessions, enrolments, course_access, leads ...).
-- Nothing is dropped, renamed or rewritten. Existing policies and functions are untouched;
-- new behaviour is added through new tables, new columns, new functions and extra
-- permissive policies.

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. Enums
-- ─────────────────────────────────────────────────────────────────────────────
create type public.course_delivery as enum ('live', 'recorded', 'hybrid');
create type public.course_level as enum ('beginner', 'intermediate', 'advanced', 'all_levels');
create type public.pricing_model as enum ('free', 'one_time', 'subscription', 'eligibility');
create type public.order_status as enum ('created', 'pending', 'paid', 'failed', 'cancelled', 'refunded');
create type public.payment_status as enum ('created', 'authorized', 'captured', 'failed', 'refunded');
create type public.refund_status as enum ('requested', 'processed', 'failed');
create type public.certificate_status as enum ('issued', 'revoked');
create type public.notification_channel as enum ('in_app', 'email', 'sms');
create type public.eligibility_status as enum ('pending', 'approved', 'rejected');

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. Course catalogue columns (all nullable or defaulted; existing rows unaffected)
-- ─────────────────────────────────────────────────────────────────────────────
alter table public.courses
  add column if not exists delivery public.course_delivery,
  add column if not exists level public.course_level,
  add column if not exists category text check (char_length(category) <= 60),
  add column if not exists duration_label text check (char_length(duration_label) <= 60),
  add column if not exists access_days integer check (access_days between 1 and 3650),
  add column if not exists eligibility_summary text check (char_length(eligibility_summary) <= 1000),
  add column if not exists certificate_min_progress integer not null default 100 check (certificate_min_progress between 0 and 100),
  add column if not exists certificate_requires_assessment boolean not null default true,
  add column if not exists instructor_name text check (char_length(instructor_name) <= 120),
  add column if not exists instructor_bio text check (char_length(instructor_bio) <= 1000),
  add column if not exists is_flagship boolean not null default false,
  add column if not exists published_at timestamptz;

alter table public.lessons
  add column if not exists video_provider text check (video_provider in ('bunny', 'vimeo', 'mux', 'cloudflare', 'youtube_unlisted')),
  add column if not exists video_ref text check (char_length(video_ref) <= 300),
  add column if not exists duration_seconds integer check (duration_seconds between 0 and 36000),
  add column if not exists is_preview boolean not null default false;

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. RBAC: roles, permissions, role_permissions, user_roles
-- profiles.role (app_role) stays the primary staff role. user_roles adds extra grants.
-- ─────────────────────────────────────────────────────────────────────────────
create table public.roles (
  key text primary key check (key ~ '^[a-z_]{2,40}$'),
  name text not null check (char_length(name) between 2 and 60),
  description text check (char_length(description) <= 300),
  is_staff boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.permissions (
  key text primary key check (key ~ '^[a-z_]+\.[a-z_]+$'),
  module text not null check (char_length(module) <= 40),
  description text not null check (char_length(description) <= 200)
);

create table public.role_permissions (
  role_key text not null references public.roles(key) on delete cascade,
  permission_key text not null references public.permissions(key) on delete cascade,
  granted_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (role_key, permission_key)
);
create index role_permissions_permission_idx on public.role_permissions(permission_key);

create table public.user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role_key text not null references public.roles(key) on delete cascade,
  granted_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (user_id, role_key)
);
create index user_roles_role_idx on public.user_roles(role_key);

-- Permission check used by every new policy and by the admin UI.
-- Super admins always pass. Other staff pass via profiles.role or an extra user_roles grant.
create or replace function private.has_permission(p_permission text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce((
    select pr.is_active and (
      pr.role = 'super_admin'
      or exists (
        select 1 from public.role_permissions rp
        where rp.permission_key = p_permission
          and (rp.role_key = pr.role::text
               or rp.role_key in (select ur.role_key from public.user_roles ur where ur.user_id = pr.id))
      )
    )
    from public.profiles pr
    where pr.id = (select auth.uid())
  ), false)
$$;

create or replace function private.my_access_impl()
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'user_id', (select auth.uid()),
    'is_staff', exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_active),
    'is_student', exists (select 1 from public.students s where s.id = (select auth.uid())),
    'role', (select p.role from public.profiles p where p.id = (select auth.uid())),
    'permissions', coalesce((
      select jsonb_agg(distinct perm.key order by perm.key)
      from public.permissions perm
      where private.has_permission(perm.key)
    ), '[]'::jsonb)
  )
$$;

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. Pricing and eligibility
-- ─────────────────────────────────────────────────────────────────────────────
create table public.course_pricing (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  model public.pricing_model not null,
  label text not null default 'Standard' check (char_length(label) between 1 and 80),
  amount_paise bigint check (amount_paise >= 0),
  compare_at_paise bigint check (compare_at_paise >= 0),
  currency text not null default 'INR' check (currency ~ '^[A-Z]{3}$'),
  billing_interval text check (billing_interval in ('month', 'quarter', 'year')),
  promo_label text check (char_length(promo_label) <= 80),
  valid_from timestamptz,
  valid_until timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint course_pricing_amount_matches_model check (
    (model in ('free', 'eligibility') and coalesce(amount_paise, 0) = 0)
    or (model in ('one_time', 'subscription') and amount_paise > 0)
  ),
  constraint course_pricing_interval_for_subscription check (model <> 'subscription' or billing_interval is not null),
  constraint course_pricing_window check (valid_until is null or valid_from is null or valid_until > valid_from)
);
create index course_pricing_course_idx on public.course_pricing(course_id) where is_active;

create table public.course_eligibility_rules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  rule_type text not null check (rule_type in ('min_age', 'prior_course', 'document_verification', 'staff_approval', 'custom')),
  description text not null check (char_length(description) between 4 and 500),
  params jsonb not null default '{}'::jsonb,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index course_eligibility_rules_course_idx on public.course_eligibility_rules(course_id) where is_active;

create table public.eligibility_requests (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  status public.eligibility_status not null default 'pending',
  note text check (char_length(note) <= 1000),
  review_note text check (char_length(review_note) <= 1000),
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (course_id, student_id)
);
create index eligibility_requests_status_idx on public.eligibility_requests(status);

-- ─────────────────────────────────────────────────────────────────────────────
-- 5. Assessments
-- ─────────────────────────────────────────────────────────────────────────────
create table public.assessments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  module_id uuid references public.course_modules(id) on delete set null,
  title text not null check (char_length(title) between 2 and 160),
  description text check (char_length(description) <= 2000),
  pass_percent integer not null default 60 check (pass_percent between 1 and 100),
  max_attempts integer not null default 3 check (max_attempts between 1 and 20),
  time_limit_minutes integer check (time_limit_minutes between 1 and 300),
  is_final boolean not null default false,
  status public.lesson_status not null default 'draft',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index assessments_course_idx on public.assessments(course_id);

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  position integer not null check (position between 1 and 500),
  prompt text not null check (char_length(prompt) between 2 and 2000),
  options jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) between 2 and 8),
  correct_index integer not null check (correct_index >= 0),
  explanation text check (char_length(explanation) <= 2000),
  points integer not null default 1 check (points between 1 and 100),
  created_at timestamptz not null default now(),
  constraint questions_correct_in_range check (correct_index < jsonb_array_length(options))
);
create index questions_assessment_idx on public.questions(assessment_id, position);

create table public.assessment_attempts (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  attempt_no integer not null check (attempt_no >= 1),
  answers jsonb not null default '{}'::jsonb,
  score integer not null default 0,
  max_score integer not null default 0,
  percent numeric(5,2) not null default 0,
  passed boolean not null default false,
  submitted_at timestamptz not null default now(),
  unique (assessment_id, student_id, attempt_no)
);
create index assessment_attempts_student_idx on public.assessment_attempts(student_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- 6. Certificates
-- ─────────────────────────────────────────────────────────────────────────────
create table public.certificates (
  id uuid primary key default gen_random_uuid(),
  certificate_no text not null unique default ('MES-C-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))),
  student_id uuid not null references public.students(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete restrict,
  status public.certificate_status not null default 'issued',
  issued_at timestamptz not null default now(),
  issued_by uuid references public.profiles(id) on delete set null,
  revoked_at timestamptz,
  revoke_reason text check (char_length(revoke_reason) <= 300),
  criteria_snapshot jsonb not null default '{}'::jsonb,
  unique (student_id, course_id)
);

-- ─────────────────────────────────────────────────────────────────────────────
-- 7. Orders, payments, refunds, webhook events (idempotent payment pipeline)
-- All writes happen server-side with the service role. Students can only read their own.
-- ─────────────────────────────────────────────────────────────────────────────
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_no text not null unique default ('MES-O-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))),
  student_id uuid not null references public.students(id) on delete restrict,
  course_id uuid not null references public.courses(id) on delete restrict,
  pricing_id uuid references public.course_pricing(id) on delete set null,
  amount_paise bigint not null check (amount_paise > 0),
  currency text not null default 'INR' check (currency ~ '^[A-Z]{3}$'),
  status public.order_status not null default 'created',
  provider text not null default 'razorpay' check (provider in ('razorpay')),
  provider_order_id text unique,
  idempotency_key text not null unique check (char_length(idempotency_key) between 16 and 200),
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_student_idx on public.orders(student_id);
create index orders_status_idx on public.orders(status);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete restrict,
  provider text not null default 'razorpay',
  provider_payment_id text not null unique,
  amount_paise bigint not null check (amount_paise > 0),
  currency text not null default 'INR',
  status public.payment_status not null,
  method text check (char_length(method) <= 40),
  signature_verified boolean not null default false,
  raw jsonb not null default '{}'::jsonb,
  captured_at timestamptz,
  created_at timestamptz not null default now()
);
create index payments_order_idx on public.payments(order_id);

create table public.payment_events (
  id bigint generated always as identity primary key,
  provider text not null,
  event_id text not null,
  event_type text not null,
  payload jsonb not null default '{}'::jsonb,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  unique (provider, event_id)
);

create table public.refunds (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments(id) on delete restrict,
  amount_paise bigint not null check (amount_paise > 0),
  status public.refund_status not null default 'requested',
  provider_refund_id text unique,
  reason text check (char_length(reason) <= 500),
  requested_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  processed_at timestamptz
);
create index refunds_payment_idx on public.refunds(payment_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- 8. Notifications, audit logs, feature flags
-- ─────────────────────────────────────────────────────────────────────────────
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  channel public.notification_channel not null default 'in_app',
  title text not null check (char_length(title) between 1 and 160),
  body text check (char_length(body) <= 2000),
  link text check (link ~ '^/' and char_length(link) <= 300),
  status text not null default 'queued' check (status in ('queued', 'sent', 'failed', 'skipped')),
  read_at timestamptz,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications(user_id, created_at desc);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid,
  action text not null check (char_length(action) <= 60),
  entity text not null check (char_length(entity) <= 60),
  entity_id text check (char_length(entity_id) <= 120),
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_logs_created_idx on public.audit_logs(created_at desc);
create index audit_logs_entity_idx on public.audit_logs(entity, entity_id);

create table public.feature_flags (
  key text primary key check (key ~ '^[a-z][a-z0-9_.]{1,60}$'),
  description text not null check (char_length(description) <= 300),
  enabled boolean not null default false,
  audience text not null default 'all' check (audience in ('all', 'staff', 'students')),
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

-- ─────────────────────────────────────────────────────────────────────────────
-- 9. updated_at triggers (reuse the existing public.touch_updated_at)
-- ─────────────────────────────────────────────────────────────────────────────
create trigger course_pricing_touch before update on public.course_pricing for each row execute function public.touch_updated_at();
create trigger course_eligibility_rules_touch before update on public.course_eligibility_rules for each row execute function public.touch_updated_at();
create trigger eligibility_requests_touch before update on public.eligibility_requests for each row execute function public.touch_updated_at();
create trigger assessments_touch before update on public.assessments for each row execute function public.touch_updated_at();
create trigger orders_touch before update on public.orders for each row execute function public.touch_updated_at();
create trigger feature_flags_touch before update on public.feature_flags for each row execute function public.touch_updated_at();

-- ─────────────────────────────────────────────────────────────────────────────
-- 10. Audit trail: generic row trigger (append-only log)
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function private.audit_row()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_row jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
begin
  insert into public.audit_logs (actor_id, action, entity, entity_id, meta)
  values (
    (select auth.uid()),
    lower(tg_op),
    tg_table_name,
    coalesce(v_row->>'id', v_row->>'key', v_row->>'role_key'),
    case when tg_op = 'UPDATE'
      then jsonb_build_object('changed', (
        select coalesce(jsonb_agg(k), '[]'::jsonb) from jsonb_object_keys(to_jsonb(new)) k
        where to_jsonb(new)->k is distinct from to_jsonb(old)->k and k not in ('updated_at')
      ))
      else '{}'::jsonb end
  );
  return null;
end $$;

create trigger audit_courses after insert or update or delete on public.courses for each row execute function private.audit_row();
create trigger audit_course_pricing after insert or update or delete on public.course_pricing for each row execute function private.audit_row();
create trigger audit_course_eligibility_rules after insert or update or delete on public.course_eligibility_rules for each row execute function private.audit_row();
create trigger audit_course_access after insert or update or delete on public.course_access for each row execute function private.audit_row();
create trigger audit_enrolments after insert or update or delete on public.enrolments for each row execute function private.audit_row();
create trigger audit_orders after insert or update on public.orders for each row execute function private.audit_row();
create trigger audit_payments after insert or update on public.payments for each row execute function private.audit_row();
create trigger audit_refunds after insert or update on public.refunds for each row execute function private.audit_row();
create trigger audit_certificates after insert or update or delete on public.certificates for each row execute function private.audit_row();
create trigger audit_role_permissions after insert or delete on public.role_permissions for each row execute function private.audit_row();
create trigger audit_user_roles after insert or delete on public.user_roles for each row execute function private.audit_row();
create trigger audit_feature_flags after insert or update on public.feature_flags for each row execute function private.audit_row();
create trigger audit_assessments after insert or update or delete on public.assessments for each row execute function private.audit_row();
create trigger audit_eligibility_requests after update on public.eligibility_requests for each row execute function private.audit_row();

-- ─────────────────────────────────────────────────────────────────────────────
-- 11. Row Level Security
-- ─────────────────────────────────────────────────────────────────────────────
alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.user_roles enable row level security;
alter table public.course_pricing enable row level security;
alter table public.course_eligibility_rules enable row level security;
alter table public.eligibility_requests enable row level security;
alter table public.assessments enable row level security;
alter table public.questions enable row level security;
alter table public.assessment_attempts enable row level security;
alter table public.certificates enable row level security;
alter table public.orders enable row level security;
alter table public.payments enable row level security;
alter table public.payment_events enable row level security;
alter table public.refunds enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_logs enable row level security;
alter table public.feature_flags enable row level security;

-- RBAC tables: staff can read; only holders of settings.manage (super admin by default) can change.
create policy "staff read roles" on public.roles for select to authenticated using ((select private.is_staff()));
create policy "staff read permissions" on public.permissions for select to authenticated using ((select private.is_staff()));
create policy "staff read role permissions" on public.role_permissions for select to authenticated using ((select private.is_staff()));
create policy "settings grant role permissions" on public.role_permissions for insert to authenticated
  with check ((select private.has_permission('settings.manage')) and granted_by = (select auth.uid()));
create policy "settings revoke role permissions" on public.role_permissions for delete to authenticated
  using ((select private.has_permission('settings.manage')));
create policy "read own or staff user roles" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select private.has_permission('staff.manage')));
create policy "staff managers grant user roles" on public.user_roles for insert to authenticated
  with check ((select private.has_permission('staff.manage')) and granted_by = (select auth.uid())
              and (role_key not in ('super_admin', 'admin') or (select private.current_role_name()) = 'super_admin'));
create policy "staff managers revoke user roles" on public.user_roles for delete to authenticated
  using ((select private.has_permission('staff.manage'))
         and (role_key not in ('super_admin', 'admin') or (select private.current_role_name()) = 'super_admin'));

-- Public catalogue reads (anonymous visitors see published courses, their modules, pricing and disclosed eligibility)
create policy "public read published courses" on public.courses for select to anon using (status = 'published');
create policy "public read modules of published courses" on public.course_modules for select to anon
  using (course_id in (select c.id from public.courses c where c.status = 'published'));
create policy "public read open batches" on public.cohorts for select to anon
  using (accepting_requests and status in ('planned', 'open'));

create policy "read active pricing" on public.course_pricing for select to anon, authenticated
  using ((is_active and course_id in (select c.id from public.courses c where c.status = 'published'))
         or (select private.is_staff()));
create policy "courses managers insert pricing" on public.course_pricing for insert to authenticated
  with check ((select private.has_permission('courses.manage')));
create policy "courses managers update pricing" on public.course_pricing for update to authenticated
  using ((select private.has_permission('courses.manage'))) with check ((select private.has_permission('courses.manage')));
create policy "courses managers delete pricing" on public.course_pricing for delete to authenticated
  using ((select private.has_permission('courses.manage')));

create policy "read active eligibility rules" on public.course_eligibility_rules for select to anon, authenticated
  using (is_active or (select private.is_staff()));
create policy "courses managers insert eligibility" on public.course_eligibility_rules for insert to authenticated
  with check ((select private.has_permission('courses.manage')));
create policy "courses managers update eligibility" on public.course_eligibility_rules for update to authenticated
  using ((select private.has_permission('courses.manage'))) with check ((select private.has_permission('courses.manage')));
create policy "courses managers delete eligibility" on public.course_eligibility_rules for delete to authenticated
  using ((select private.has_permission('courses.manage')));

create policy "read own or staff eligibility requests" on public.eligibility_requests for select to authenticated
  using (student_id = (select auth.uid()) or (select private.has_permission('enrolments.manage')));
create policy "enrolment managers review eligibility" on public.eligibility_requests for update to authenticated
  using ((select private.has_permission('enrolments.manage'))) with check ((select private.has_permission('enrolments.manage')));

-- Extra staff reads for support / instructors (additive to the existing policies)
create policy "students.view read students" on public.students for select to authenticated
  using ((select private.has_permission('students.view')));
create policy "instructors manage lessons insert" on public.lessons for insert to authenticated
  with check ((select private.has_permission('lessons.manage')));
create policy "instructors manage lessons update" on public.lessons for update to authenticated
  using ((select private.has_permission('lessons.manage'))) with check ((select private.has_permission('lessons.manage')));
create policy "instructors manage sessions insert" on public.cohort_sessions for insert to authenticated
  with check ((select private.has_permission('live_classes.manage')));
create policy "instructors manage sessions update" on public.cohort_sessions for update to authenticated
  using ((select private.has_permission('live_classes.manage'))) with check ((select private.has_permission('live_classes.manage')));
create policy "instructors mark attendance insert" on public.attendance for insert to authenticated
  with check ((select private.has_permission('live_classes.manage')));
create policy "instructors mark attendance update" on public.attendance for update to authenticated
  using ((select private.has_permission('live_classes.manage'))) with check ((select private.has_permission('live_classes.manage')));

-- Assessments: students see published assessments of their courses; questions are staff-only
-- (students receive questions without answers through public.assessment_for_attempt()).
create policy "read assessments" on public.assessments for select to authenticated
  using ((select private.is_staff())
         or (status = 'published' and course_id in (select private.my_course_ids())));
create policy "assessment managers insert" on public.assessments for insert to authenticated
  with check ((select private.has_permission('assessments.manage')));
create policy "assessment managers update" on public.assessments for update to authenticated
  using ((select private.has_permission('assessments.manage'))) with check ((select private.has_permission('assessments.manage')));
create policy "assessment managers delete" on public.assessments for delete to authenticated
  using ((select private.has_permission('assessments.manage')));
create policy "staff read questions" on public.questions for select to authenticated using ((select private.is_staff()));
create policy "assessment managers insert questions" on public.questions for insert to authenticated
  with check ((select private.has_permission('assessments.manage')));
create policy "assessment managers update questions" on public.questions for update to authenticated
  using ((select private.has_permission('assessments.manage'))) with check ((select private.has_permission('assessments.manage')));
create policy "assessment managers delete questions" on public.questions for delete to authenticated
  using ((select private.has_permission('assessments.manage')));
create policy "read own or staff attempts" on public.assessment_attempts for select to authenticated
  using (student_id = (select auth.uid()) or (select private.is_staff()));

-- Certificates
create policy "read own or staff certificates" on public.certificates for select to authenticated
  using (student_id = (select auth.uid()) or (select private.is_staff()));
create policy "certificate managers update" on public.certificates for update to authenticated
  using ((select private.has_permission('certificates.manage'))) with check ((select private.has_permission('certificates.manage')));

-- Orders / payments / refunds: read-only for owners and payment staff. No client writes at all.
create policy "read own or staff orders" on public.orders for select to authenticated
  using (student_id = (select auth.uid()) or (select private.has_permission('payments.view')));
create policy "read own or staff payments" on public.payments for select to authenticated
  using (order_id in (select o.id from public.orders o where o.student_id = (select auth.uid()))
         or (select private.has_permission('payments.view')));
create policy "payment staff read refunds" on public.refunds for select to authenticated
  using ((select private.has_permission('payments.view')));
-- payment_events: no policies → only the service role can touch it.

-- Notifications
create policy "read own notifications" on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy "mark own notifications read" on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Audit logs: append-only via triggers; readable by audit.view holders.
create policy "audit readers" on public.audit_logs for select to authenticated using ((select private.has_permission('audit.view')));
revoke insert, update, delete on public.audit_logs from anon, authenticated;

-- Feature flags: readable by everyone (non-sensitive), changed only with settings.manage.
create policy "read feature flags" on public.feature_flags for select to anon, authenticated using (true);
create policy "settings update flags" on public.feature_flags for update to authenticated
  using ((select private.has_permission('settings.manage'))) with check ((select private.has_permission('settings.manage')));

-- Lock down writes that must only ever come from the server (service role bypasses RLS).
revoke insert, update, delete on public.orders, public.payments, public.payment_events, public.refunds from anon, authenticated;
revoke all on public.payment_events from anon, authenticated;
revoke insert, delete on public.certificates from anon, authenticated;
revoke insert, update, delete on public.assessment_attempts from anon, authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 12. Compatibility views for the platform vocabulary (security_invoker → underlying RLS applies)
-- ─────────────────────────────────────────────────────────────────────────────
create view public.batches with (security_invoker = on) as select * from public.cohorts;
create view public.batch_members with (security_invoker = on) as select * from public.enrolments;
create view public.enrollments with (security_invoker = on) as select * from public.enrolments;
create view public.entitlements with (security_invoker = on) as select * from public.course_access;
create view public.live_sessions with (security_invoker = on) as select * from public.cohort_sessions;
create view public.enquiries with (security_invoker = on) as select * from public.leads where channel = 'website';
revoke insert, update, delete on public.batches, public.batch_members, public.enrollments, public.entitlements, public.live_sessions, public.enquiries from anon, authenticated;
