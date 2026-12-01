-- MES Institute web platform · migration 16
-- IPO Alerts. The IPO data itself (dates, price band, lot size, subscription) is read live from the Upstox IPO API
-- with a read-only Analytics Token and is NOT stored here. These tables hold:
--   • ipo_alert_subscriptions — who wants the "opens today" email (signed-in accounts only)
--   • ipo_watchlist           — per-IPO reminders (email on the opening day and on the last bidding day)
--   • ipo_overrides           — staff can hide an IPO from the website and the emails
--   • ipo_alert_runs          — one row per run of the daily alert job
--   • ipo_alert_deliveries    — one row per (person, IPO, alert kind), so an alert is never sent twice
-- The alert job runs on the server with the service-role key; students only touch their own rows.

insert into public.permissions (key, module, description)
values ('ipo.manage', 'ipo', 'Manage the IPO Alerts page and the IPO alert emails')
on conflict (key) do nothing;
insert into public.role_permissions (role_key, permission_key) values ('admin', 'ipo.manage') on conflict do nothing;

insert into public.feature_flags (key, description, enabled, audience)
values ('ipo.email_alerts', 'IPO email alerts: sign-ups on the IPO Alerts page and the daily alert email', true, 'all')
on conflict (key) do nothing;

-- ─── Tables ────────────────────────────────────────────────────────────────

create table public.ipo_alert_subscriptions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  enabled boolean not null default true,
  include_sme boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index ipo_alert_subscriptions_enabled_idx on public.ipo_alert_subscriptions (user_id) where enabled;

create table public.ipo_watchlist (
  user_id uuid not null references auth.users (id) on delete cascade,
  ipo_id text not null check (ipo_id ~ '^[a-z0-9][a-z0-9-]{1,119}$'),
  ipo_name text not null check (char_length(ipo_name) between 1 and 200),
  created_at timestamptz not null default now(),
  primary key (user_id, ipo_id)
);
create index ipo_watchlist_ipo_id_idx on public.ipo_watchlist (ipo_id);

-- id = the Upstox IPO id (e.g. "autofurnish-limited-ipo"); named "id" so the audit log records it.
create table public.ipo_overrides (
  id text primary key check (id ~ '^[a-z0-9][a-z0-9-]{1,119}$'),
  ipo_name text check (ipo_name is null or char_length(ipo_name) <= 200),
  hidden boolean not null default false,
  reason text check (reason is null or char_length(reason) <= 200),
  updated_by uuid default auth.uid() references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);
create index ipo_overrides_updated_by_idx on public.ipo_overrides (updated_by);

create table public.ipo_alert_runs (
  id uuid primary key default gen_random_uuid(),
  trigger text not null check (trigger in ('cron', 'manual')),
  alert_date date not null,
  started_by uuid references auth.users (id) on delete set null,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  ipos_today integer not null default 0 check (ipos_today >= 0),
  recipients integer not null default 0 check (recipients >= 0),
  emails_sent integer not null default 0 check (emails_sent >= 0),
  emails_failed integer not null default 0 check (emails_failed >= 0),
  message text check (message is null or char_length(message) <= 500)
);
create index ipo_alert_runs_started_at_idx on public.ipo_alert_runs (started_at desc);
create index ipo_alert_runs_started_by_idx on public.ipo_alert_runs (started_by);

create table public.ipo_alert_deliveries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  ipo_id text not null check (ipo_id ~ '^[a-z0-9][a-z0-9-]{1,119}$'),
  kind text not null check (kind in ('opens_today', 'closes_today')),
  alert_date date not null,
  status text not null default 'pending' check (status in ('pending', 'sent', 'failed')),
  run_id uuid references public.ipo_alert_runs (id) on delete set null,
  provider_message_id text check (provider_message_id is null or char_length(provider_message_id) <= 200),
  error text check (error is null or char_length(error) <= 300),
  claimed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint ipo_alert_deliveries_once unique (user_id, ipo_id, kind)
);
create index ipo_alert_deliveries_run_id_idx on public.ipo_alert_deliveries (run_id);
create index ipo_alert_deliveries_status_idx on public.ipo_alert_deliveries (status, created_at desc);

create trigger ipo_alert_subscriptions_touch before update on public.ipo_alert_subscriptions for each row execute function public.touch_updated_at();
create trigger ipo_overrides_touch before update on public.ipo_overrides for each row execute function public.touch_updated_at();
create trigger audit_ipo_overrides after insert or update or delete on public.ipo_overrides for each row execute function private.audit_row();

-- ─── Row Level Security ────────────────────────────────────────────────────

alter table public.ipo_alert_subscriptions enable row level security;
alter table public.ipo_watchlist enable row level security;
alter table public.ipo_overrides enable row level security;
alter table public.ipo_alert_runs enable row level security;
alter table public.ipo_alert_deliveries enable row level security;

revoke all on public.ipo_alert_subscriptions, public.ipo_watchlist, public.ipo_overrides, public.ipo_alert_runs, public.ipo_alert_deliveries
  from anon, authenticated;
grant select, insert, update, delete on public.ipo_alert_subscriptions to authenticated;
grant select, insert, delete on public.ipo_watchlist to authenticated;
grant select on public.ipo_overrides to anon;
grant select, insert, update, delete on public.ipo_overrides to authenticated;
grant select on public.ipo_alert_runs, public.ipo_alert_deliveries to authenticated;

-- Own subscription only (staff with ipo.manage can read counts).
create policy "own ipo subscription read" on public.ipo_alert_subscriptions for select to authenticated
  using (user_id = (select auth.uid()) or (select private.has_permission('ipo.manage')));
create policy "own ipo subscription insert" on public.ipo_alert_subscriptions for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "own ipo subscription update" on public.ipo_alert_subscriptions for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own ipo subscription delete" on public.ipo_alert_subscriptions for delete to authenticated
  using (user_id = (select auth.uid()));

-- Own reminders only, at most 50 per person.
create policy "own ipo watchlist read" on public.ipo_watchlist for select to authenticated
  using (user_id = (select auth.uid()) or (select private.has_permission('ipo.manage')));
create policy "own ipo watchlist insert" on public.ipo_watchlist for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (select count(*) from public.ipo_watchlist w where w.user_id = (select auth.uid())) < 50
  );
create policy "own ipo watchlist delete" on public.ipo_watchlist for delete to authenticated
  using (user_id = (select auth.uid()));

-- Hidden IPOs are public knowledge (the website filters them out); only ipo.manage can change them.
create policy "read ipo overrides" on public.ipo_overrides for select to anon, authenticated using (true);
create policy "ipo.manage insert overrides" on public.ipo_overrides for insert to authenticated
  with check ((select private.has_permission('ipo.manage')));
create policy "ipo.manage update overrides" on public.ipo_overrides for update to authenticated
  using ((select private.has_permission('ipo.manage'))) with check ((select private.has_permission('ipo.manage')));
create policy "ipo.manage delete overrides" on public.ipo_overrides for delete to authenticated
  using ((select private.has_permission('ipo.manage')));

-- Run history and the delivery log: staff read; written only by the server job (service role).
create policy "ipo.manage read alert runs" on public.ipo_alert_runs for select to authenticated
  using ((select private.has_permission('ipo.manage')));
create policy "ipo.manage read alert deliveries" on public.ipo_alert_deliveries for select to authenticated
  using ((select private.has_permission('ipo.manage')));

-- ─── Server-only functions (service role) ──────────────────────────────────

-- Everyone who should be considered by today's run: confirmed, not banned or deleted, and either subscribed
-- to the daily email or watching at least one IPO.
create or replace function public.ipo_alert_recipients()
 returns table (user_id uuid, email text, digest boolean, include_sme boolean, watched text[])
 language sql
 stable
 security definer
 set search_path to ''
as $function$
  with people as (
    select s.user_id from public.ipo_alert_subscriptions s where s.enabled
    union
    select w.user_id from public.ipo_watchlist w
  )
  select
    u.id,
    u.email::text,
    coalesce(s.enabled, false),
    coalesce(s.include_sme, false),
    coalesce((select array_agg(w.ipo_id order by w.ipo_id) from public.ipo_watchlist w where w.user_id = u.id), '{}'::text[])
  from people p
  join auth.users u on u.id = p.user_id
  left join public.ipo_alert_subscriptions s on s.user_id = u.id
  where u.email is not null
    and u.email_confirmed_at is not null
    and u.deleted_at is null
    and (u.banned_until is null or u.banned_until < now());
$function$;

-- Claims deliveries for one run. A row is claimed when it is new, when an earlier attempt failed, or when an
-- earlier claim never finished (pending for over 15 minutes). Returns only the rows this call claimed, so two
-- overlapping runs can never email the same person about the same IPO twice.
create or replace function public.ipo_claim_deliveries(p_run_id uuid, p_items jsonb)
 returns table (user_id uuid, ipo_id text, kind text)
 language plpgsql
 security definer
 set search_path to ''
as $function$
#variable_conflict use_column
begin
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) > 5000 then
    raise exception 'p_items must be an array of at most 5000 items';
  end if;
  return query
  insert into public.ipo_alert_deliveries as d (user_id, ipo_id, kind, alert_date, run_id)
  select (i->>'user_id')::uuid, i->>'ipo_id', i->>'kind', (i->>'alert_date')::date, p_run_id
  from jsonb_array_elements(p_items) i
  on conflict on constraint ipo_alert_deliveries_once do update
    set status = 'pending', run_id = excluded.run_id, alert_date = excluded.alert_date,
        claimed_at = now(), error = null, provider_message_id = null
    where d.status = 'failed' or (d.status = 'pending' and d.claimed_at < now() - interval '15 minutes')
  returning d.user_id, d.ipo_id, d.kind;
end;
$function$;

revoke execute on function public.ipo_alert_recipients() from public, anon, authenticated;
revoke execute on function public.ipo_claim_deliveries(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.ipo_alert_recipients() to service_role;
grant execute on function public.ipo_claim_deliveries(uuid, jsonb) to service_role;
