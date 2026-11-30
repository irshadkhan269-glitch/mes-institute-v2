-- MES Institute web platform · migration 3 of 4
-- RPCs (private SECURITY DEFINER implementation + thin public SECURITY INVOKER wrapper, matching
-- the existing project convention), explicit grants, and reference data (roles, permissions,
-- feature flags). Additive only.

-- ─────────────────────────────────────────────────────────────────────────────
-- Public catalogue: curriculum outline (titles only, never lesson bodies or video refs)
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function private.course_outline_impl(p_course uuid)
returns table (module_id uuid, module_position int, module_title text, module_summary text,
               lesson_position int, lesson_title text, duration_seconds int, is_preview boolean)
language sql stable security definer set search_path = ''
as $$
  select m.id, m.position, m.title, m.summary, l.position, l.title, l.duration_seconds, coalesce(l.is_preview, false)
  from public.course_modules m
  join public.courses c on c.id = m.course_id and c.status = 'published'
  left join public.lessons l on l.module_id = m.id and l.status = 'published'
  where m.course_id = p_course
  order by m.position, l.position
$$;
create or replace function public.course_outline(p_course uuid)
returns table (module_id uuid, module_position int, module_title text, module_summary text,
               lesson_position int, lesson_title text, duration_seconds int, is_preview boolean)
language sql stable set search_path = ''
as $$ select * from private.course_outline_impl(p_course) $$;

-- ─────────────────────────────────────────────────────────────────────────────
-- Website enquiry → CRM lead (validated, consent required, rate limited per contact)
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function private.submit_enquiry_impl(
  p_full_name text, p_mobile text, p_email text, p_interest text, p_experience text,
  p_message text, p_consent boolean, p_source text, p_attribution jsonb)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_name text := btrim(coalesce(p_full_name, ''));
  v_mobile text := nullif(regexp_replace(coalesce(p_mobile, ''), '[^0-9+]', '', 'g'), '');
  v_email text := nullif(lower(btrim(coalesce(p_email, ''))), '');
  v_recent int;
  v_ref text;
begin
  if char_length(v_name) < 2 or char_length(v_name) > 120 then
    raise exception 'Please enter your full name' using errcode = 'P0001', hint = 'invalid_name';
  end if;
  if v_mobile is null and v_email is null then
    raise exception 'Please share a mobile number or email' using errcode = 'P0001', hint = 'missing_contact';
  end if;
  if v_mobile is not null and v_mobile !~ '^\+?[0-9]{10,15}$' then
    raise exception 'Please enter a valid mobile number' using errcode = 'P0001', hint = 'invalid_mobile';
  end if;
  if v_email is not null and (char_length(v_email) > 160 or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$') then
    raise exception 'Please enter a valid email' using errcode = 'P0001', hint = 'invalid_email';
  end if;
  if coalesce(p_consent, false) is not true then
    raise exception 'Consent is required to contact you' using errcode = 'P0001', hint = 'consent_required';
  end if;

  select count(*) into v_recent from public.leads
  where channel = 'website' and created_at > now() - interval '15 minutes'
    and ((v_mobile is not null and mobile = v_mobile) or (v_email is not null and email = v_email));
  if v_recent >= 3 then
    raise exception 'We already have your enquiry — our team will be in touch shortly' using errcode = 'P0001', hint = 'rate_limited';
  end if;

  insert into public.leads (full_name, mobile, email, interest, experience, message, channel, source, attribution, consent, consent_at)
  values (
    v_name, v_mobile, v_email,
    left(coalesce(nullif(btrim(p_interest), ''), 'general'), 60),
    left(nullif(btrim(coalesce(p_experience, '')), ''), 60),
    left(coalesce(p_message, ''), 4000),
    'website',
    left(nullif(btrim(coalesce(p_source, '')), ''), 120),
    coalesce(p_attribution, '{}'::jsonb),
    true, now()
  )
  returning reference into v_ref;
  return v_ref;
end $$;
create or replace function public.submit_enquiry(
  p_full_name text, p_mobile text, p_email text, p_interest text, p_experience text,
  p_message text, p_consent boolean, p_source text, p_attribution jsonb)
returns text language sql set search_path = ''
as $$ select private.submit_enquiry_impl(p_full_name, p_mobile, p_email, p_interest, p_experience, p_message, p_consent, p_source, p_attribution) $$;

-- ─────────────────────────────────────────────────────────────────────────────
-- Enrolment: free courses and eligibility-based courses
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function private.active_pricing(p_course uuid)
returns setof public.course_pricing
language sql stable security definer set search_path = ''
as $$
  select * from public.course_pricing
  where course_id = p_course and is_active
    and (valid_from is null or valid_from <= now())
    and (valid_until is null or valid_until > now())
$$;

create or replace function private.enrol_free_course_impl(p_course uuid)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_course public.courses%rowtype;
  v_existing uuid;
  v_id uuid;
begin
  if not exists (select 1 from public.students where id = (select auth.uid())) then
    raise exception 'Only student accounts can enrol' using errcode = '42501';
  end if;
  select * into v_course from public.courses where id = p_course and status = 'published';
  if not found then
    raise exception 'Course not available' using errcode = 'P0001', hint = 'not_available';
  end if;
  if not exists (select 1 from private.active_pricing(p_course) where model = 'free') then
    raise exception 'This course is not free to join' using errcode = 'P0001', hint = 'not_free';
  end if;
  if exists (select 1 from public.course_eligibility_rules where course_id = p_course and is_active)
     and not exists (select 1 from public.eligibility_requests
                     where course_id = p_course and student_id = (select auth.uid()) and status = 'approved') then
    raise exception 'Eligibility must be verified first' using errcode = 'P0001', hint = 'eligibility_required';
  end if;

  select id into v_existing from public.course_access
  where student_id = (select auth.uid()) and course_id = p_course and revoked_at is null
    and (ends_at is null or ends_at > now());
  if v_existing is not null then
    return v_existing;
  end if;

  insert into public.course_access (student_id, course_id, source, note, ends_at)
  values ((select auth.uid()), p_course, 'free', 'Self-enrolled (free course)',
          case when v_course.access_days is not null then now() + make_interval(days => v_course.access_days) end)
  returning id into v_id;
  return v_id;
end $$;
create or replace function public.enrol_free_course(p_course uuid)
returns uuid language sql set search_path = ''
as $$ select private.enrol_free_course_impl(p_course) $$;

create or replace function private.request_eligibility_impl(p_course uuid, p_note text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare v_id uuid;
begin
  if not exists (select 1 from public.students where id = (select auth.uid())) then
    raise exception 'Only student accounts can apply' using errcode = '42501';
  end if;
  if not exists (select 1 from public.courses where id = p_course and status = 'published') then
    raise exception 'Course not available' using errcode = 'P0001', hint = 'not_available';
  end if;
  insert into public.eligibility_requests (course_id, student_id, note)
  values (p_course, (select auth.uid()), left(nullif(btrim(coalesce(p_note, '')), ''), 1000))
  on conflict (course_id, student_id) do update
    set note = excluded.note,
        status = case when public.eligibility_requests.status = 'rejected' then 'pending'::public.eligibility_status
                      else public.eligibility_requests.status end
  returning id into v_id;
  return v_id;
end $$;
create or replace function public.request_eligibility(p_course uuid, p_note text)
returns uuid language sql set search_path = ''
as $$ select private.request_eligibility_impl(p_course, p_note) $$;

-- When staff approve an eligibility request for a free/eligibility course, grant access.
create or replace function private.eligibility_grant_access()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare v_days int;
begin
  if new.status = 'approved' and old.status is distinct from 'approved' then
    new.reviewed_at := coalesce(new.reviewed_at, now());
    new.reviewed_by := coalesce(new.reviewed_by, (select p.id from public.profiles p where p.id = (select auth.uid())));
    if exists (select 1 from private.active_pricing(new.course_id) where model in ('free', 'eligibility'))
       and not exists (select 1 from public.course_access a where a.student_id = new.student_id and a.course_id = new.course_id
                       and a.revoked_at is null and (a.ends_at is null or a.ends_at > now())) then
      select access_days into v_days from public.courses where id = new.course_id;
      insert into public.course_access (student_id, course_id, source, note, granted_by, ends_at)
      values (new.student_id, new.course_id, 'staff', 'Eligibility approved', new.reviewed_by,
              case when v_days is not null then now() + make_interval(days => v_days) end);
    end if;
  end if;
  return new;
end $$;
create trigger eligibility_requests_grant before update on public.eligibility_requests
  for each row execute function private.eligibility_grant_access();

-- ─────────────────────────────────────────────────────────────────────────────
-- Video playback resume
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function private.save_lesson_position_impl(p_lesson uuid, p_position int, p_watched int)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.students where id = (select auth.uid())) then
    raise exception 'Only students record lesson progress' using errcode = '42501';
  end if;
  if not private.can_open_lesson(p_lesson) then
    raise exception 'Lesson not available' using errcode = '42501', hint = 'no_access';
  end if;
  insert into public.lesson_progress (student_id, lesson_id, last_position_seconds, watched_seconds)
  values ((select auth.uid()), p_lesson, greatest(0, least(coalesce(p_position, 0), 36000)), greatest(0, least(coalesce(p_watched, 0), 36000)))
  on conflict (student_id, lesson_id) do update
    set last_position_seconds = excluded.last_position_seconds,
        watched_seconds = greatest(public.lesson_progress.watched_seconds, excluded.watched_seconds),
        last_activity_at = now();
end $$;
create or replace function public.save_lesson_position(p_lesson uuid, p_position int, p_watched int)
returns void language sql set search_path = ''
as $$ select private.save_lesson_position_impl(p_lesson, p_position, p_watched) $$;

-- ─────────────────────────────────────────────────────────────────────────────
-- Assessments
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function private.assessment_for_attempt_impl(p_assessment uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_a public.assessments%rowtype;
  v_used int;
begin
  select * into v_a from public.assessments where id = p_assessment;
  if not found or (v_a.status <> 'published' and not private.is_staff()) then
    raise exception 'Assessment not available' using errcode = 'P0001', hint = 'not_available';
  end if;
  if not private.is_staff() and v_a.course_id not in (select private.my_course_ids()) then
    raise exception 'Assessment not available' using errcode = '42501', hint = 'no_access';
  end if;
  select count(*) into v_used from public.assessment_attempts where assessment_id = p_assessment and student_id = (select auth.uid());
  return jsonb_build_object(
    'id', v_a.id, 'title', v_a.title, 'description', v_a.description, 'course_id', v_a.course_id,
    'pass_percent', v_a.pass_percent, 'max_attempts', v_a.max_attempts, 'time_limit_minutes', v_a.time_limit_minutes,
    'is_final', v_a.is_final, 'attempts_used', v_used,
    'best_percent', (select max(percent) from public.assessment_attempts where assessment_id = p_assessment and student_id = (select auth.uid())),
    'passed', exists (select 1 from public.assessment_attempts where assessment_id = p_assessment and student_id = (select auth.uid()) and passed),
    'questions', coalesce((
      select jsonb_agg(jsonb_build_object('id', q.id, 'position', q.position, 'prompt', q.prompt, 'options', q.options, 'points', q.points) order by q.position)
      from public.questions q where q.assessment_id = p_assessment
    ), '[]'::jsonb)
  );
end $$;
create or replace function public.assessment_for_attempt(p_assessment uuid)
returns jsonb language sql stable set search_path = ''
as $$ select private.assessment_for_attempt_impl(p_assessment) $$;

create or replace function private.submit_assessment_impl(p_assessment uuid, p_answers jsonb)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_a public.assessments%rowtype;
  v_used int;
  v_score int := 0;
  v_max int := 0;
  v_pct numeric(5,2);
  v_passed boolean;
  v_review jsonb := '[]'::jsonb;
  q record;
  v_choice int;
begin
  if not exists (select 1 from public.students where id = (select auth.uid())) then
    raise exception 'Only students can submit assessments' using errcode = '42501';
  end if;
  select * into v_a from public.assessments where id = p_assessment and status = 'published';
  if not found or v_a.course_id not in (select private.my_course_ids()) then
    raise exception 'Assessment not available' using errcode = '42501', hint = 'no_access';
  end if;
  select count(*) into v_used from public.assessment_attempts where assessment_id = p_assessment and student_id = (select auth.uid());
  if v_used >= v_a.max_attempts then
    raise exception 'No attempts left' using errcode = 'P0001', hint = 'no_attempts_left';
  end if;
  if jsonb_typeof(coalesce(p_answers, '{}'::jsonb)) <> 'object' then
    raise exception 'Invalid answers' using errcode = 'P0001', hint = 'invalid_answers';
  end if;

  for q in select id, correct_index, points, explanation from public.questions where assessment_id = p_assessment order by position loop
    v_max := v_max + q.points;
    v_choice := case when (p_answers->>q.id::text) ~ '^[0-9]+$' then (p_answers->>q.id::text)::int end;
    if coalesce(v_choice = q.correct_index, false) then v_score := v_score + q.points; end if;
    v_review := v_review || jsonb_build_object('question_id', q.id, 'correct', coalesce(v_choice = q.correct_index, false),
                                               'correct_index', q.correct_index, 'explanation', q.explanation);
  end loop;
  if v_max = 0 then
    raise exception 'This assessment has no questions yet' using errcode = 'P0001', hint = 'empty';
  end if;
  v_pct := round((v_score::numeric / v_max) * 100, 2);
  v_passed := v_pct >= v_a.pass_percent;

  insert into public.assessment_attempts (assessment_id, student_id, attempt_no, answers, score, max_score, percent, passed)
  values (p_assessment, (select auth.uid()), v_used + 1, p_answers, v_score, v_max, v_pct, v_passed);

  return jsonb_build_object('score', v_score, 'max_score', v_max, 'percent', v_pct, 'passed', v_passed,
                            'pass_percent', v_a.pass_percent, 'attempt_no', v_used + 1,
                            'attempts_left', v_a.max_attempts - v_used - 1,
                            -- answers are revealed only once the student passes or uses all attempts
                            'review', case when v_passed or v_used + 1 >= v_a.max_attempts then v_review else null end);
end $$;
create or replace function public.submit_assessment(p_assessment uuid, p_answers jsonb)
returns jsonb language sql set search_path = ''
as $$ select private.submit_assessment_impl(p_assessment, p_answers) $$;

-- ─────────────────────────────────────────────────────────────────────────────
-- Course progress + certificates
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function private.course_progress_for(p_student uuid, p_course uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  with lessons as (
    select l.id from public.lessons l where l.course_id = p_course and l.status = 'published'
  ), done as (
    select count(*) n from public.lesson_progress lp
    where lp.student_id = p_student and lp.completed_at is not null and lp.lesson_id in (select id from lessons)
  ), finals as (
    select a.id from public.assessments a where a.course_id = p_course and a.status = 'published' and a.is_final
  ), passed as (
    select count(distinct at.assessment_id) n from public.assessment_attempts at
    where at.student_id = p_student and at.passed and at.assessment_id in (select id from finals)
  ), c as (select * from public.courses where id = p_course)
  select jsonb_build_object(
    'total_lessons', (select count(*) from lessons),
    'completed_lessons', (select n from done),
    'percent', case when (select count(*) from lessons) = 0 then 0
                    else round(((select n from done)::numeric / (select count(*) from lessons)) * 100) end,
    'final_assessments', (select count(*) from finals),
    'final_assessments_passed', (select n from passed),
    'min_progress', (select certificate_min_progress from c),
    'requires_assessment', (select certificate_requires_assessment from c),
    'eligible', (select count(*) from lessons) > 0
      and (case when (select count(*) from lessons) = 0 then 0
                else round(((select n from done)::numeric / (select count(*) from lessons)) * 100) end) >= (select certificate_min_progress from c)
      and (not (select certificate_requires_assessment from c)
           or ((select count(*) from finals) > 0 and (select n from passed) >= (select count(*) from finals))),
    'certificate_no', (select ce.certificate_no from public.certificates ce where ce.student_id = p_student and ce.course_id = p_course and ce.status = 'issued')
  )
$$;

create or replace function private.course_progress_impl(p_course uuid)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if p_course not in (select private.my_course_ids()) then
    raise exception 'Course not available' using errcode = '42501', hint = 'no_access';
  end if;
  return private.course_progress_for((select auth.uid()), p_course);
end $$;
create or replace function public.course_progress(p_course uuid)
returns jsonb language sql stable set search_path = ''
as $$ select private.course_progress_impl(p_course) $$;

create or replace function private.claim_certificate_impl(p_course uuid)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_progress jsonb;
  v_no text;
begin
  if not exists (select 1 from public.students where id = (select auth.uid())) then
    raise exception 'Only students can claim certificates' using errcode = '42501';
  end if;
  if p_course not in (select private.my_course_ids()) then
    raise exception 'Course not available' using errcode = '42501', hint = 'no_access';
  end if;
  v_progress := private.course_progress_for((select auth.uid()), p_course);
  if v_progress->>'certificate_no' is not null then
    return v_progress;
  end if;
  if not (v_progress->>'eligible')::boolean then
    raise exception 'Completion criteria not met yet' using errcode = 'P0001', hint = 'not_eligible';
  end if;
  insert into public.certificates (student_id, course_id, criteria_snapshot)
  values ((select auth.uid()), p_course, v_progress)
  on conflict (student_id, course_id) do nothing
  returning certificate_no into v_no;
  return private.course_progress_for((select auth.uid()), p_course);
end $$;
create or replace function public.claim_certificate(p_course uuid)
returns jsonb language sql set search_path = ''
as $$ select private.claim_certificate_impl(p_course) $$;

-- Public certificate verification by exact certificate number.
create or replace function private.verify_certificate_impl(p_no text)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce((
    select jsonb_build_object('valid', ce.status = 'issued', 'status', ce.status, 'certificate_no', ce.certificate_no,
                              'student_name', s.full_name, 'course_title', c.title, 'issued_at', ce.issued_at)
    from public.certificates ce
    join public.students s on s.id = ce.student_id
    join public.courses c on c.id = ce.course_id
    where ce.certificate_no = upper(btrim(p_no))
  ), jsonb_build_object('valid', false, 'status', 'not_found'))
$$;
create or replace function public.verify_certificate(p_no text)
returns jsonb language sql stable set search_path = ''
as $$ select private.verify_certificate_impl(p_no) $$;

-- ─────────────────────────────────────────────────────────────────────────────
-- Payments: fulfil an order after the server has verified the gateway signature.
-- Idempotent: repeated calls (client verify + webhook) grant access exactly once.
-- Executable by service_role only.
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function private.fulfil_order_impl(
  p_order uuid, p_provider_payment_id text, p_amount_paise bigint, p_method text, p_raw jsonb, p_signature_verified boolean)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_order public.orders%rowtype;
  v_days int;
begin
  select * into v_order from public.orders where id = p_order for update;
  if not found then
    raise exception 'Unknown order' using errcode = 'P0001', hint = 'unknown_order';
  end if;
  if p_amount_paise <> v_order.amount_paise then
    update public.orders set status = 'failed' where id = p_order and status <> 'paid';
    raise exception 'Amount mismatch' using errcode = 'P0001', hint = 'amount_mismatch';
  end if;

  insert into public.payments (order_id, provider, provider_payment_id, amount_paise, currency, status, method, signature_verified, raw, captured_at)
  values (p_order, v_order.provider, p_provider_payment_id, p_amount_paise, v_order.currency, 'captured', left(p_method, 40),
          coalesce(p_signature_verified, false), coalesce(p_raw, '{}'::jsonb), now())
  on conflict (provider_payment_id) do update
    set signature_verified = public.payments.signature_verified or excluded.signature_verified;

  if v_order.status = 'paid' then
    return jsonb_build_object('order_id', p_order, 'status', 'paid', 'already_fulfilled', true);
  end if;

  update public.orders set status = 'paid', paid_at = now() where id = p_order;

  if not exists (select 1 from public.course_access a where a.student_id = v_order.student_id and a.course_id = v_order.course_id
                 and a.revoked_at is null and (a.ends_at is null or a.ends_at > now())) then
    select access_days into v_days from public.courses where id = v_order.course_id;
    insert into public.course_access (student_id, course_id, source, note, ends_at)
    values (v_order.student_id, v_order.course_id, 'payment', 'Order ' || v_order.order_no,
            case when v_days is not null then now() + make_interval(days => v_days) end);
  end if;

  insert into public.notifications (user_id, title, body, link, status, sent_at)
  values (v_order.student_id, 'Payment confirmed', 'Your enrolment is active. Welcome to MES Institute.', '/academy', 'sent', now());

  return jsonb_build_object('order_id', p_order, 'status', 'paid', 'already_fulfilled', false);
end $$;
create or replace function public.fulfil_order(
  p_order uuid, p_provider_payment_id text, p_amount_paise bigint, p_method text, p_raw jsonb, p_signature_verified boolean)
returns jsonb language sql set search_path = ''
as $$ select private.fulfil_order_impl(p_order, p_provider_payment_id, p_amount_paise, p_method, p_raw, p_signature_verified) $$;

-- ─────────────────────────────────────────────────────────────────────────────
-- Admin overview counters
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function private.admin_overview_impl()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not private.has_permission('overview.view') then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'students', (select count(*) from public.students),
    'students_7d', (select count(*) from public.students where created_at > now() - interval '7 days'),
    'courses_published', (select count(*) from public.courses where status = 'published'),
    'courses_draft', (select count(*) from public.courses where status = 'draft'),
    'active_access', (select count(*) from public.course_access where revoked_at is null and (ends_at is null or ends_at > now())),
    'enrolments_pending', (select count(*) from public.enrolments where status in ('requested', 'awaiting_payment')),
    'enquiries_new', (select count(*) from public.leads where status = 'new'),
    'enquiries_7d', (select count(*) from public.leads where created_at > now() - interval '7 days'),
    'upcoming_sessions', (select count(*) from public.cohort_sessions where starts_at > now() and starts_at < now() + interval '7 days'),
    'orders_paid', (select count(*) from public.orders where status = 'paid'),
    'revenue_paise', (select coalesce(sum(amount_paise), 0) from public.orders where status = 'paid'),
    'certificates', (select count(*) from public.certificates where status = 'issued'),
    'eligibility_pending', (select count(*) from public.eligibility_requests where status = 'pending')
  );
end $$;
create or replace function public.admin_overview()
returns jsonb language sql stable set search_path = ''
as $$ select private.admin_overview_impl() $$;

create or replace function public.my_access()
returns jsonb language sql stable set search_path = ''
as $$ select private.my_access_impl() $$;

-- ─────────────────────────────────────────────────────────────────────────────
-- Grants: deny by default, then allow exactly what each role needs.
-- ─────────────────────────────────────────────────────────────────────────────
revoke execute on function
  private.has_permission(text), private.my_access_impl(), private.audit_row(),
  private.course_outline_impl(uuid), private.submit_enquiry_impl(text, text, text, text, text, text, boolean, text, jsonb),
  private.active_pricing(uuid), private.enrol_free_course_impl(uuid), private.request_eligibility_impl(uuid, text),
  private.eligibility_grant_access(), private.save_lesson_position_impl(uuid, int, int),
  private.assessment_for_attempt_impl(uuid), private.submit_assessment_impl(uuid, jsonb),
  private.course_progress_for(uuid, uuid), private.course_progress_impl(uuid), private.claim_certificate_impl(uuid),
  private.verify_certificate_impl(text), private.fulfil_order_impl(uuid, text, bigint, text, jsonb, boolean),
  private.admin_overview_impl()
from public, anon, authenticated;

revoke execute on function
  public.course_outline(uuid), public.submit_enquiry(text, text, text, text, text, text, boolean, text, jsonb),
  public.enrol_free_course(uuid), public.request_eligibility(uuid, text), public.save_lesson_position(uuid, int, int),
  public.assessment_for_attempt(uuid), public.submit_assessment(uuid, jsonb), public.course_progress(uuid),
  public.claim_certificate(uuid), public.verify_certificate(text),
  public.fulfil_order(uuid, text, bigint, text, jsonb, boolean), public.admin_overview(), public.my_access()
from public, anon, authenticated;

-- Signed-in users (students + staff)
grant execute on function
  private.has_permission(text), private.my_access_impl(), private.active_pricing(uuid),
  private.course_outline_impl(uuid), private.submit_enquiry_impl(text, text, text, text, text, text, boolean, text, jsonb),
  private.enrol_free_course_impl(uuid), private.request_eligibility_impl(uuid, text), private.save_lesson_position_impl(uuid, int, int),
  private.assessment_for_attempt_impl(uuid), private.submit_assessment_impl(uuid, jsonb),
  private.course_progress_impl(uuid), private.claim_certificate_impl(uuid), private.verify_certificate_impl(text),
  private.admin_overview_impl()
to authenticated;
grant execute on function
  public.course_outline(uuid), public.submit_enquiry(text, text, text, text, text, text, boolean, text, jsonb),
  public.enrol_free_course(uuid), public.request_eligibility(uuid, text), public.save_lesson_position(uuid, int, int),
  public.assessment_for_attempt(uuid), public.submit_assessment(uuid, jsonb), public.course_progress(uuid),
  public.claim_certificate(uuid), public.verify_certificate(text), public.admin_overview(), public.my_access()
to authenticated;

-- Anonymous visitors: catalogue outline, enquiry form, certificate verification only.
-- (Schema USAGE for anon is granted in the next migration, after verifying no other private
-- function is executable by PUBLIC.)
grant execute on function
  private.course_outline_impl(uuid), private.submit_enquiry_impl(text, text, text, text, text, text, boolean, text, jsonb),
  private.verify_certificate_impl(text)
to anon;
grant execute on function
  public.course_outline(uuid), public.submit_enquiry(text, text, text, text, text, text, boolean, text, jsonb),
  public.verify_certificate(text)
to anon;

-- Server only
grant execute on function private.fulfil_order_impl(uuid, text, bigint, text, jsonb, boolean), public.fulfil_order(uuid, text, bigint, text, jsonb, boolean) to service_role;

-- ─────────────────────────────────────────────────────────────────────────────
-- Reference data
-- ─────────────────────────────────────────────────────────────────────────────
insert into public.roles (key, name, description, is_staff, sort_order) values
  ('super_admin', 'Super Admin', 'Full control, including permissions and modules', true, 1),
  ('admin', 'Admin', 'Runs academics, students, payments and staff', true, 2),
  ('instructor', 'Instructor', 'Teaches: lessons, live classes, assessments', true, 3),
  ('support', 'Support', 'Helps students and handles enquiries', true, 4),
  ('office_manager', 'Office Manager', 'CRM and enrolment operations (existing role)', true, 5),
  ('senior_manager', 'Senior Manager', 'CRM and enrolment operations (existing role)', true, 6),
  ('manager', 'Manager', 'Counselling team manager (existing role)', true, 7),
  ('team_lead', 'Team Lead', 'Counselling team lead (existing role)', true, 8),
  ('member', 'Team Member', 'Counsellor (existing role)', true, 9),
  ('student', 'Student', 'Learner account', false, 10)
on conflict (key) do nothing;

insert into public.permissions (key, module, description) values
  ('overview.view', 'overview', 'See the admin overview'),
  ('students.view', 'students', 'View student records'),
  ('students.manage', 'students', 'Edit student records and access'),
  ('courses.manage', 'courses', 'Create and edit courses, pricing and eligibility'),
  ('lessons.manage', 'lessons', 'Create and edit modules and lessons'),
  ('batches.manage', 'batches', 'Create and edit batches'),
  ('live_classes.manage', 'live_classes', 'Schedule live classes and mark attendance'),
  ('assessments.manage', 'assessments', 'Create and edit assessments and questions'),
  ('enrolments.manage', 'enrolments', 'Confirm enrolments and review eligibility'),
  ('payments.view', 'payments', 'View orders and payments'),
  ('payments.refund', 'payments', 'Request refunds'),
  ('certificates.manage', 'certificates', 'Issue and revoke certificates'),
  ('enquiries.view', 'enquiries', 'View enquiries'),
  ('enquiries.manage', 'enquiries', 'Update and assign enquiries'),
  ('staff.manage', 'staff', 'Invite staff and assign roles'),
  ('settings.manage', 'settings', 'Change permissions and feature modules'),
  ('audit.view', 'audit', 'Read the audit log')
on conflict (key) do nothing;

insert into public.role_permissions (role_key, permission_key)
select r, p from (values
  ('admin', 'overview.view'), ('admin', 'students.view'), ('admin', 'students.manage'), ('admin', 'courses.manage'),
  ('admin', 'lessons.manage'), ('admin', 'batches.manage'), ('admin', 'live_classes.manage'), ('admin', 'assessments.manage'),
  ('admin', 'enrolments.manage'), ('admin', 'payments.view'), ('admin', 'payments.refund'), ('admin', 'certificates.manage'),
  ('admin', 'enquiries.view'), ('admin', 'enquiries.manage'), ('admin', 'staff.manage'), ('admin', 'audit.view'),
  ('instructor', 'overview.view'), ('instructor', 'students.view'), ('instructor', 'lessons.manage'),
  ('instructor', 'live_classes.manage'), ('instructor', 'assessments.manage'),
  ('support', 'overview.view'), ('support', 'students.view'), ('support', 'enquiries.view'), ('support', 'enquiries.manage'),
  ('support', 'payments.view'),
  ('office_manager', 'overview.view'), ('office_manager', 'students.view'), ('office_manager', 'enrolments.manage'),
  ('office_manager', 'batches.manage'), ('office_manager', 'enquiries.view'), ('office_manager', 'enquiries.manage'),
  ('office_manager', 'payments.view'),
  ('senior_manager', 'overview.view'), ('senior_manager', 'students.view'), ('senior_manager', 'enrolments.manage'),
  ('senior_manager', 'enquiries.view'), ('senior_manager', 'enquiries.manage'), ('senior_manager', 'payments.view'),
  ('manager', 'overview.view'), ('manager', 'enquiries.view'), ('manager', 'enquiries.manage'),
  ('team_lead', 'overview.view'), ('team_lead', 'enquiries.view'), ('team_lead', 'enquiries.manage'),
  ('member', 'overview.view'), ('member', 'enquiries.view')
) as t(r, p)
on conflict do nothing;

insert into public.feature_flags (key, description, enabled, audience) values
  ('module.trading_lab', 'Trading Practice Lab (simulated data only)', true, 'all'),
  ('module.live_classes', 'Live classes and batch calendar', true, 'all'),
  ('module.assessments', 'Quizzes and assessments', true, 'all'),
  ('module.certificates', 'MES Institute completion certificates', true, 'all'),
  ('module.payments', 'Online course payments (needs gateway keys)', false, 'all'),
  ('module.resources', 'Learning resources and articles', true, 'all'),
  ('auth.mobile_otp', 'Mobile OTP sign-in (needs an SMS provider in Supabase Auth)', false, 'all'),
  ('lab.advanced_simulator', 'Advanced simulator, virtual portfolios, backtesting (planned)', false, 'staff'),
  ('lab.gamification', 'Badges and streaks (planned)', false, 'staff')
on conflict (key) do nothing;

-- Flagship course metadata derived from existing data (the bootcamp has live batches and recorded lessons).
update public.courses
set is_flagship = true,
    delivery = coalesce(delivery, 'hybrid'),
    duration_label = coalesce(duration_label, '30 days'),
    category = coalesce(category, 'bootcamp'),
    level = coalesce(level, 'beginner'),
    published_at = coalesce(published_at, created_at)
where slug = '30-day-bootcamp';
