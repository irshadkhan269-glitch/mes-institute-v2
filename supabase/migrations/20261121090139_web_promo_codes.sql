-- MES Institute web platform · migration 14
-- Promo codes for one-time course purchases. Codes are readable only by staff with promotions.manage
-- (students cannot list them); students get a server-computed quote through quote_promo_code(), throttled
-- per student. A code's use is recorded when the payment is fulfilled.

insert into public.permissions (key, module, description)
values ('promotions.manage', 'promotions', 'Create and manage promo codes')
on conflict (key) do nothing;
insert into public.role_permissions (role_key, permission_key) values ('admin', 'promotions.manage') on conflict do nothing;

create table public.promo_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  description text check (description is null or length(description) <= 200),
  discount_type text not null check (discount_type in ('percent', 'amount')),
  percent_off numeric(5, 2) check (percent_off > 0 and percent_off < 100),
  amount_off_paise bigint check (amount_off_paise > 0),
  course_id uuid references public.courses (id) on delete cascade,
  valid_from timestamptz,
  valid_until timestamptz,
  max_redemptions integer check (max_redemptions > 0),
  per_student_limit integer not null default 1 check (per_student_limit between 1 and 100),
  min_amount_paise bigint check (min_amount_paise >= 0),
  is_active boolean not null default true,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint promo_codes_code_format check (code ~ '^[A-Z0-9][A-Z0-9_-]{2,31}$'),
  constraint promo_codes_value check (
    (discount_type = 'percent' and percent_off is not null and amount_off_paise is null)
    or (discount_type = 'amount' and amount_off_paise is not null and percent_off is null)
  ),
  constraint promo_codes_window check (valid_from is null or valid_until is null or valid_until > valid_from)
);
create unique index promo_codes_code_key on public.promo_codes (code);
create index promo_codes_course_id_idx on public.promo_codes (course_id);
create index promo_codes_created_by_idx on public.promo_codes (created_by);

create table public.promo_redemptions (
  id uuid primary key default gen_random_uuid(),
  promo_code_id uuid not null references public.promo_codes (id) on delete restrict,
  order_id uuid not null unique references public.orders (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete restrict,
  discount_paise bigint not null check (discount_paise >= 0),
  redeemed_at timestamptz not null default now()
);
create index promo_redemptions_code_idx on public.promo_redemptions (promo_code_id);
create index promo_redemptions_student_idx on public.promo_redemptions (student_id);

alter table public.orders
  add column promo_code_id uuid references public.promo_codes (id) on delete set null,
  add column discount_paise bigint not null default 0 check (discount_paise >= 0),
  add column list_amount_paise bigint check (list_amount_paise > 0);
create index orders_promo_code_id_idx on public.orders (promo_code_id);

create trigger promo_codes_touch before update on public.promo_codes for each row execute function public.touch_updated_at();
create trigger audit_promo_codes after insert or delete or update on public.promo_codes for each row execute function private.audit_row();

-- RLS: staff with promotions.manage only. Redemptions are written by fulfilment (definer) only.
alter table public.promo_codes enable row level security;
alter table public.promo_redemptions enable row level security;
revoke all on public.promo_codes, public.promo_redemptions from anon;
grant select, insert, update, delete on public.promo_codes to authenticated;
grant select on public.promo_redemptions to authenticated;

create policy "promotions.manage read promo codes" on public.promo_codes for select to authenticated
  using ((select private.has_permission('promotions.manage')));
create policy "promotions.manage insert promo codes" on public.promo_codes for insert to authenticated
  with check ((select private.has_permission('promotions.manage')));
create policy "promotions.manage update promo codes" on public.promo_codes for update to authenticated
  using ((select private.has_permission('promotions.manage'))) with check ((select private.has_permission('promotions.manage')));
create policy "promotions.manage delete promo codes" on public.promo_codes for delete to authenticated
  using ((select private.has_permission('promotions.manage')));
create policy "staff read promo redemptions" on public.promo_redemptions for select to authenticated
  using ((select private.has_permission('promotions.manage')) or (select private.has_permission('payments.view')));

-- Quote a code against a purchasable price. Server-computed; never trusts a client amount.
create or replace function private.quote_promo_code_impl(p_code text, p_pricing_id uuid)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_code text := upper(btrim(coalesce(p_code, '')));
  v_price public.course_pricing%rowtype;
  v_promo public.promo_codes%rowtype;
  v_rl record;
  v_used integer;
  v_mine integer;
  v_discount bigint;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'reason', 'sign_in');
  end if;
  select * into v_rl from private.rate_limit_hit_impl('promo:' || v_uid::text, 10, 600);
  if not v_rl.allowed then
    return jsonb_build_object('ok', false, 'reason', 'rate_limited', 'retry_after', v_rl.retry_after);
  end if;
  if v_code !~ '^[A-Z0-9][A-Z0-9_-]{2,31}$' then
    return jsonb_build_object('ok', false, 'reason', 'not_found');
  end if;

  select * into v_price from public.course_pricing
  where id = p_pricing_id and is_active and model = 'one_time' and amount_paise is not null and amount_paise > 100
    and (valid_from is null or valid_from <= now()) and (valid_until is null or valid_until > now());
  if not found then
    return jsonb_build_object('ok', false, 'reason', 'not_purchasable');
  end if;

  select * into v_promo from public.promo_codes where code = v_code;
  if not found or not v_promo.is_active then
    return jsonb_build_object('ok', false, 'reason', 'not_found');
  end if;
  if v_promo.valid_from is not null and v_promo.valid_from > now() then
    return jsonb_build_object('ok', false, 'reason', 'not_started');
  end if;
  if v_promo.valid_until is not null and v_promo.valid_until <= now() then
    return jsonb_build_object('ok', false, 'reason', 'expired');
  end if;
  if v_promo.course_id is not null and v_promo.course_id <> v_price.course_id then
    return jsonb_build_object('ok', false, 'reason', 'wrong_course');
  end if;
  if v_promo.min_amount_paise is not null and v_price.amount_paise < v_promo.min_amount_paise then
    return jsonb_build_object('ok', false, 'reason', 'below_minimum');
  end if;
  select count(*) into v_used from public.promo_redemptions where promo_code_id = v_promo.id;
  if v_promo.max_redemptions is not null and v_used >= v_promo.max_redemptions then
    return jsonb_build_object('ok', false, 'reason', 'exhausted');
  end if;
  select count(*) into v_mine from public.promo_redemptions where promo_code_id = v_promo.id and student_id = v_uid;
  if v_mine >= v_promo.per_student_limit then
    return jsonb_build_object('ok', false, 'reason', 'already_used');
  end if;

  v_discount := case when v_promo.discount_type = 'percent'
    then floor(v_price.amount_paise * v_promo.percent_off / 100)::bigint
    else v_promo.amount_off_paise end;
  -- Keep at least ₹1 payable (gateway minimum).
  v_discount := least(v_discount, v_price.amount_paise - 100);
  if v_discount <= 0 then
    return jsonb_build_object('ok', false, 'reason', 'no_discount');
  end if;

  return jsonb_build_object(
    'ok', true,
    'promo_code_id', v_promo.id,
    'code', v_promo.code,
    'description', v_promo.description,
    'pricing_id', v_price.id,
    'course_id', v_price.course_id,
    'currency', v_price.currency,
    'list_paise', v_price.amount_paise,
    'discount_paise', v_discount,
    'final_paise', v_price.amount_paise - v_discount
  );
end $function$;

create or replace function public.quote_promo_code(p_code text, p_pricing_id uuid)
 returns jsonb
 language sql
 security invoker
 set search_path to ''
as $function$ select private.quote_promo_code_impl(p_code, p_pricing_id) $function$;

revoke all on function private.quote_promo_code_impl(text, uuid) from public, anon;
revoke all on function public.quote_promo_code(text, uuid) from public, anon;
grant execute on function private.quote_promo_code_impl(text, uuid) to authenticated, service_role;
grant execute on function public.quote_promo_code(text, uuid) to authenticated, service_role;

-- Fulfilment: unchanged, plus recording the promo redemption for discounted orders.
create or replace function private.fulfil_order_impl(p_order uuid, p_provider_payment_id text, p_amount_paise bigint, p_method text, p_raw jsonb, p_signature_verified boolean)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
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

  if v_order.promo_code_id is not null then
    insert into public.promo_redemptions (promo_code_id, order_id, student_id, discount_paise)
    values (v_order.promo_code_id, v_order.id, v_order.student_id, coalesce(v_order.discount_paise, 0))
    on conflict (order_id) do nothing;
  end if;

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
end $function$;
