-- MES Institute web platform · migration 15
-- 30-day SL & Target trading challenge log.
-- Students place trades in their own broker accounts, outside this website, and record each day's plan
-- (entry, stop-loss, target, quantity), the outcome and a short review here. The website never places,
-- routes or suggests orders.
-- Writes go through definer RPCs: one entry per IST calendar day, days are numbered in order, and a
-- plan cannot be rewritten after the fact. Only today's unreviewed entry can be deleted and logged again.
-- Rule checks (risk %, reward-to-risk) are shown to the student rather than enforced, so the log
-- reflects what actually happened.

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. Course settings (null challenge_days = no challenge for that course)
-- ─────────────────────────────────────────────────────────────────────────────
alter table public.courses
  add column if not exists challenge_days integer check (challenge_days between 1 and 90),
  add column if not exists challenge_max_risk_pct numeric(4, 2) check (challenge_max_risk_pct > 0 and challenge_max_risk_pct <= 10),
  add column if not exists challenge_min_rr numeric(4, 2) check (challenge_min_rr >= 0.5 and challenge_min_rr <= 10),
  add column if not exists certificate_requires_challenge boolean not null default false;

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. Tables
-- ─────────────────────────────────────────────────────────────────────────────
create type public.challenge_entry_kind as enum ('trade', 'no_trade');
create type public.trade_side as enum ('long', 'short');
create type public.challenge_outcome as enum ('target_hit', 'stop_hit', 'manual_exit', 'not_triggered');

create table public.trading_challenges (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade,
  capital_inr numeric(14, 2) check (capital_inr > 0 and capital_inr <= 1000000000),
  started_on date not null default ((now() at time zone 'Asia/Kolkata')::date),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, course_id)
);
create index trading_challenges_course_idx on public.trading_challenges (course_id);

create table public.challenge_entries (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references public.trading_challenges (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  day_no integer not null check (day_no between 1 and 90),
  trade_date date not null,
  kind public.challenge_entry_kind not null,
  instrument text check (char_length(instrument) between 1 and 40),
  side public.trade_side,
  entry_price numeric(12, 2) check (entry_price > 0),
  stop_loss numeric(12, 2) check (stop_loss > 0),
  target_price numeric(12, 2) check (target_price > 0),
  quantity integer check (quantity between 1 and 10000000),
  plan_note text check (char_length(plan_note) <= 1000),
  outcome public.challenge_outcome,
  exit_price numeric(12, 2) check (exit_price > 0),
  followed_plan boolean,
  review_note text check (char_length(review_note) <= 1000),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (challenge_id, day_no),
  unique (challenge_id, trade_date),
  constraint challenge_entries_trade_fields check (
    (kind = 'no_trade' and instrument is null and side is null and entry_price is null and stop_loss is null
      and target_price is null and quantity is null and outcome is null and exit_price is null)
    or (kind = 'trade' and instrument is not null and side is not null and entry_price is not null
      and stop_loss is not null and target_price is not null and quantity is not null)
  ),
  constraint challenge_entries_levels check (
    kind = 'no_trade'
    or (side = 'long' and stop_loss < entry_price and target_price > entry_price)
    or (side = 'short' and stop_loss > entry_price and target_price < entry_price)
  ),
  constraint challenge_entries_exit check (
    (outcome is null and exit_price is null)
    or (outcome = 'not_triggered' and exit_price is null)
    or (outcome in ('target_hit', 'stop_hit', 'manual_exit') and exit_price is not null)
  )
);
create index challenge_entries_student_idx on public.challenge_entries (student_id);

create trigger trading_challenges_touch before update on public.trading_challenges for each row execute function public.touch_updated_at();
create trigger challenge_entries_touch before update on public.challenge_entries for each row execute function public.touch_updated_at();

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. RLS: students read their own log; staff with students.view read all. No direct writes.
-- ─────────────────────────────────────────────────────────────────────────────
alter table public.trading_challenges enable row level security;
alter table public.challenge_entries enable row level security;
revoke all on public.trading_challenges, public.challenge_entries from anon, authenticated;
grant select on public.trading_challenges, public.challenge_entries to authenticated;

create policy "read own or staff challenges" on public.trading_challenges for select to authenticated
  using (student_id = (select auth.uid()) or (select private.has_permission('students.view')));
create policy "read own or staff challenge entries" on public.challenge_entries for select to authenticated
  using (student_id = (select auth.uid()) or (select private.has_permission('students.view')));

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. Student RPCs
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function private.start_challenge_impl(p_course uuid, p_capital numeric)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not exists (select 1 from public.students where id = (select auth.uid())) then
    raise exception 'Only students can join the challenge' using errcode = '42501';
  end if;
  if p_course not in (select private.my_course_ids()) then
    raise exception 'Course not available' using errcode = '42501', hint = 'no_access';
  end if;
  if not exists (select 1 from public.courses where id = p_course and status = 'published' and challenge_days is not null) then
    raise exception 'This course has no trading challenge.' using errcode = 'P0001';
  end if;
  if p_capital is not null and (p_capital <= 0 or p_capital > 1000000000) then
    raise exception 'Enter your challenge capital in rupees, or leave it blank.' using errcode = 'P0001';
  end if;

  select id into v_id from public.trading_challenges where student_id = (select auth.uid()) and course_id = p_course for update;
  if v_id is null then
    insert into public.trading_challenges (student_id, course_id, capital_inr)
    values ((select auth.uid()), p_course, round(p_capital, 2))
    returning id into v_id;
    return v_id;
  end if;
  if exists (select 1 from public.challenge_entries where challenge_id = v_id) then
    raise exception 'Your challenge capital is fixed once you log your first day.' using errcode = 'P0001';
  end if;
  update public.trading_challenges set capital_inr = round(p_capital, 2) where id = v_id;
  return v_id;
end $$;

create or replace function private.log_challenge_day_impl(
  p_course uuid, p_kind text, p_instrument text, p_side text, p_entry numeric, p_stop numeric, p_target numeric,
  p_quantity integer, p_note text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_challenge uuid;
  v_days integer;
  v_day integer;
  v_id uuid;
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_instrument text := upper(nullif(trim(p_instrument), ''));
  v_note text := nullif(trim(p_note), '');
begin
  if not exists (select 1 from public.students where id = (select auth.uid())) then
    raise exception 'Only students can log challenge days' using errcode = '42501';
  end if;
  if p_course not in (select private.my_course_ids()) then
    raise exception 'Course not available' using errcode = '42501', hint = 'no_access';
  end if;
  select challenge_days into v_days from public.courses where id = p_course;
  if v_days is null then
    raise exception 'This course has no trading challenge.' using errcode = 'P0001';
  end if;
  -- Lock the challenge row so two submissions can't take the same day number.
  select id into v_challenge from public.trading_challenges
  where student_id = (select auth.uid()) and course_id = p_course for update;
  if v_challenge is null then
    raise exception 'Start the challenge first.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.challenge_entries where challenge_id = v_challenge and trade_date = v_today) then
    raise exception 'You have already logged today. Come back on your next trading day.' using errcode = 'P0001';
  end if;
  select coalesce(max(day_no), 0) + 1 into v_day from public.challenge_entries where challenge_id = v_challenge;
  if v_day > v_days then
    raise exception 'Your challenge is already complete.' using errcode = 'P0001';
  end if;
  if v_note is not null and char_length(v_note) > 1000 then
    raise exception 'Keep your note under 1,000 characters.' using errcode = 'P0001';
  end if;

  if p_kind = 'no_trade' then
    if v_note is null then
      raise exception 'Add a short reason for not trading today.' using errcode = 'P0001';
    end if;
    insert into public.challenge_entries (challenge_id, student_id, day_no, trade_date, kind, plan_note)
    values (v_challenge, (select auth.uid()), v_day, v_today, 'no_trade', v_note)
    returning id into v_id;
  elsif p_kind = 'trade' then
    if v_instrument is null or char_length(v_instrument) > 40 then
      raise exception 'Enter the instrument you traded (up to 40 characters).' using errcode = 'P0001';
    end if;
    if p_side is null or p_side not in ('long', 'short') then
      raise exception 'Choose long (buy first) or short (sell first).' using errcode = 'P0001';
    end if;
    if p_entry is null or p_stop is null or p_target is null or p_entry <= 0 or p_stop <= 0 or p_target <= 0
       or p_entry > 10000000000 or p_stop > 10000000000 or p_target > 10000000000 then
      raise exception 'Enter entry, stop-loss and target prices in rupees.' using errcode = 'P0001';
    end if;
    if p_quantity is null or p_quantity < 1 or p_quantity > 10000000 then
      raise exception 'Enter the quantity (at least 1).' using errcode = 'P0001';
    end if;
    if p_side = 'long' and not (round(p_stop, 2) < round(p_entry, 2) and round(p_target, 2) > round(p_entry, 2)) then
      raise exception 'For a long trade, the stop-loss must be below the entry and the target above it.' using errcode = 'P0001';
    end if;
    if p_side = 'short' and not (round(p_stop, 2) > round(p_entry, 2) and round(p_target, 2) < round(p_entry, 2)) then
      raise exception 'For a short trade, the stop-loss must be above the entry and the target below it.' using errcode = 'P0001';
    end if;
    insert into public.challenge_entries (
      challenge_id, student_id, day_no, trade_date, kind, instrument, side, entry_price, stop_loss, target_price, quantity, plan_note)
    values (
      v_challenge, (select auth.uid()), v_day, v_today, 'trade', v_instrument, p_side::public.trade_side,
      round(p_entry, 2), round(p_stop, 2), round(p_target, 2), p_quantity, v_note)
    returning id into v_id;
  else
    raise exception 'Choose whether you traded today.' using errcode = 'P0001';
  end if;

  if v_day = v_days then
    update public.trading_challenges set completed_at = now() where id = v_challenge;
  end if;
  return jsonb_build_object('id', v_id, 'day_no', v_day, 'completed', v_day = v_days);
end $$;

create or replace function private.record_challenge_review_impl(
  p_entry uuid, p_outcome text, p_exit numeric, p_followed boolean, p_review text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_kind public.challenge_entry_kind;
  v_course uuid;
  v_review text := nullif(trim(p_review), '');
begin
  if not exists (select 1 from public.students where id = (select auth.uid())) then
    raise exception 'Only students can review challenge days' using errcode = '42501';
  end if;
  select e.kind, c.course_id into v_kind, v_course
  from public.challenge_entries e join public.trading_challenges c on c.id = e.challenge_id
  where e.id = p_entry and e.student_id = (select auth.uid())
  for update of e;
  if v_kind is null then
    raise exception 'Challenge entry not found.' using errcode = 'P0001';
  end if;
  if v_course not in (select private.my_course_ids()) then
    raise exception 'Course not available' using errcode = '42501', hint = 'no_access';
  end if;
  if p_followed is null then
    raise exception 'Say whether you followed your plan.' using errcode = 'P0001';
  end if;
  if v_review is not null and char_length(v_review) > 1000 then
    raise exception 'Keep your review under 1,000 characters.' using errcode = 'P0001';
  end if;

  if v_kind = 'trade' then
    if p_outcome is null or p_outcome not in ('target_hit', 'stop_hit', 'manual_exit', 'not_triggered') then
      raise exception 'Choose how the trade ended.' using errcode = 'P0001';
    end if;
    if p_outcome <> 'not_triggered' and (p_exit is null or p_exit <= 0 or p_exit > 10000000000) then
      raise exception 'Enter your exit price in rupees.' using errcode = 'P0001';
    end if;
    update public.challenge_entries
    set outcome = p_outcome::public.challenge_outcome,
        exit_price = case when p_outcome = 'not_triggered' then null else round(p_exit, 2) end,
        followed_plan = p_followed,
        review_note = v_review,
        reviewed_at = now()
    where id = p_entry;
  else
    update public.challenge_entries
    set followed_plan = p_followed, review_note = v_review, reviewed_at = now()
    where id = p_entry;
  end if;
end $$;

create or replace function private.delete_challenge_entry_impl(p_entry uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_challenge uuid;
begin
  if not exists (select 1 from public.students where id = (select auth.uid())) then
    raise exception 'Only students can change their challenge log' using errcode = '42501';
  end if;
  select e.challenge_id into v_challenge
  from public.challenge_entries e
  where e.id = p_entry
    and e.student_id = (select auth.uid())
    and e.trade_date = (now() at time zone 'Asia/Kolkata')::date
    and e.reviewed_at is null
    and e.day_no = (select max(x.day_no) from public.challenge_entries x where x.challenge_id = e.challenge_id);
  if v_challenge is null then
    raise exception 'Only today''s entry can be removed, and only before you review it.' using errcode = 'P0001';
  end if;
  perform 1 from public.trading_challenges where id = v_challenge for update;
  delete from public.challenge_entries where id = p_entry;
  update public.trading_challenges set completed_at = null where id = v_challenge;
end $$;

create or replace function public.start_challenge(p_course uuid, p_capital numeric)
returns uuid language sql set search_path = ''
as $$ select private.start_challenge_impl(p_course, p_capital) $$;
create or replace function public.log_challenge_day(
  p_course uuid, p_kind text, p_instrument text, p_side text, p_entry numeric, p_stop numeric, p_target numeric,
  p_quantity integer, p_note text)
returns jsonb language sql set search_path = ''
as $$ select private.log_challenge_day_impl(p_course, p_kind, p_instrument, p_side, p_entry, p_stop, p_target, p_quantity, p_note) $$;
create or replace function public.record_challenge_review(p_entry uuid, p_outcome text, p_exit numeric, p_followed boolean, p_review text)
returns void language sql set search_path = ''
as $$ select private.record_challenge_review_impl(p_entry, p_outcome, p_exit, p_followed, p_review) $$;
create or replace function public.delete_challenge_entry(p_entry uuid)
returns void language sql set search_path = ''
as $$ select private.delete_challenge_entry_impl(p_entry) $$;

revoke execute on function
  private.start_challenge_impl(uuid, numeric),
  private.log_challenge_day_impl(uuid, text, text, text, numeric, numeric, numeric, integer, text),
  private.record_challenge_review_impl(uuid, text, numeric, boolean, text),
  private.delete_challenge_entry_impl(uuid),
  public.start_challenge(uuid, numeric),
  public.log_challenge_day(uuid, text, text, text, numeric, numeric, numeric, integer, text),
  public.record_challenge_review(uuid, text, numeric, boolean, text),
  public.delete_challenge_entry(uuid)
from public, anon, authenticated;
grant execute on function
  private.start_challenge_impl(uuid, numeric),
  private.log_challenge_day_impl(uuid, text, text, text, numeric, numeric, numeric, integer, text),
  private.record_challenge_review_impl(uuid, text, numeric, boolean, text),
  private.delete_challenge_entry_impl(uuid),
  public.start_challenge(uuid, numeric),
  public.log_challenge_day(uuid, text, text, text, numeric, numeric, numeric, integer, text),
  public.record_challenge_review(uuid, text, numeric, boolean, text),
  public.delete_challenge_entry(uuid)
to authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 5. Certificate criteria: optionally require a completed challenge log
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
  ), c as (
    select *, (certificate_requires_challenge and challenge_days is not null) as needs_challenge
    from public.courses where id = p_course
  ), logged as (
    select count(*) n from public.challenge_entries e
    join public.trading_challenges t on t.id = e.challenge_id
    where t.student_id = p_student and t.course_id = p_course
  )
  select jsonb_build_object(
    'total_lessons', (select count(*) from lessons),
    'completed_lessons', (select n from done),
    'percent', case when (select count(*) from lessons) = 0 then 0
                    else round(((select n from done)::numeric / (select count(*) from lessons)) * 100) end,
    'final_assessments', (select count(*) from finals),
    'final_assessments_passed', (select n from passed),
    'min_progress', (select certificate_min_progress from c),
    'requires_assessment', (select certificate_requires_assessment from c),
    'requires_challenge', coalesce((select needs_challenge from c), false),
    'challenge_days', (select challenge_days from c),
    'challenge_days_logged', (select n from logged),
    'eligible', (select count(*) from lessons) > 0
      and (case when (select count(*) from lessons) = 0 then 0
                else round(((select n from done)::numeric / (select count(*) from lessons)) * 100) end) >= (select certificate_min_progress from c)
      and (not (select certificate_requires_assessment from c)
           or ((select count(*) from finals) > 0 and (select n from passed) >= (select count(*) from finals)))
      and (not coalesce((select needs_challenge from c), false)
           or (select n from logged) >= (select challenge_days from c)),
    'certificate_no', (select ce.certificate_no from public.certificates ce where ce.student_id = p_student and ce.course_id = p_course and ce.status = 'issued')
  )
$$;

-- ─────────────────────────────────────────────────────────────────────────────
-- 6. Feature module toggle (Admin → Settings)
-- ─────────────────────────────────────────────────────────────────────────────
insert into public.feature_flags (key, description, enabled, audience)
values ('module.challenge', 'Trading challenge log (students record trades placed in their own broker accounts)', true, 'all')
on conflict (key) do nothing;
