-- MES Institute web platform · migration 13
-- Shared fixed-window rate limiter so limits hold across serverless instances. Callable only with the
-- service-role key (server side); browsers cannot reach it. Keys arrive already hashed (no raw IPs stored).
create table if not exists private.rate_limits (
  key text primary key,
  window_start timestamptz not null,
  hits integer not null
);
alter table private.rate_limits enable row level security;
revoke all on private.rate_limits from public, anon, authenticated;
create index if not exists rate_limits_window_start_idx on private.rate_limits (window_start);

create or replace function private.rate_limit_hit_impl(p_key text, p_limit integer, p_window_seconds integer)
 returns table (allowed boolean, remaining integer, retry_after integer)
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
  v_now timestamptz := clock_timestamp();
  v_window interval;
  v_row private.rate_limits%rowtype;
begin
  if p_key is null or length(p_key) = 0 or length(p_key) > 200 then
    raise exception 'invalid key' using errcode = '22023';
  end if;
  if p_limit < 1 or p_limit > 100000 or p_window_seconds < 1 or p_window_seconds > 86400 then
    raise exception 'invalid limit' using errcode = '22023';
  end if;
  v_window := make_interval(secs => p_window_seconds);

  insert into private.rate_limits as r (key, window_start, hits)
  values (p_key, v_now, 1)
  on conflict (key) do update set
    hits = case when r.window_start + v_window <= v_now then 1 else r.hits + 1 end,
    window_start = case when r.window_start + v_window <= v_now then v_now else r.window_start end
  returning r.* into v_row;

  -- Opportunistic cleanup of stale windows (≈1% of calls).
  if random() < 0.01 then
    delete from private.rate_limits where window_start < v_now - interval '1 day';
  end if;

  return query select
    v_row.hits <= p_limit,
    greatest(p_limit - v_row.hits, 0),
    case when v_row.hits > p_limit
      then greatest(1, ceil(extract(epoch from (v_row.window_start + v_window - v_now))))::integer
      else 0 end;
end $function$;

create or replace function public.rate_limit_hit(p_key text, p_limit integer, p_window_seconds integer)
 returns table (allowed boolean, remaining integer, retry_after integer)
 language sql
 security invoker
 set search_path to ''
as $function$
  select * from private.rate_limit_hit_impl(p_key, p_limit, p_window_seconds)
$function$;

revoke all on function private.rate_limit_hit_impl(text, integer, integer) from public, anon, authenticated;
revoke all on function public.rate_limit_hit(text, integer, integer) from public, anon, authenticated;
grant usage on schema private to service_role;
grant execute on function private.rate_limit_hit_impl(text, integer, integer) to service_role;
grant execute on function public.rate_limit_hit(text, integer, integer) to service_role;
