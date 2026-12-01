-- MES Institute web platform · migration 17
-- The 50-reminder cap on ipo_watchlist counted rows of the same table inside its own insert policy, which
-- Postgres rejects as infinite recursion. Count through a definer helper instead (it only ever counts the
-- caller's own rows).

create or replace function private.my_ipo_watch_count()
 returns integer
 language sql
 stable
 security definer
 set search_path to ''
as $function$
  select count(*)::integer from public.ipo_watchlist where user_id = (select auth.uid());
$function$;
revoke execute on function private.my_ipo_watch_count() from public, anon;
grant execute on function private.my_ipo_watch_count() to authenticated;

drop policy "own ipo watchlist insert" on public.ipo_watchlist;
create policy "own ipo watchlist insert" on public.ipo_watchlist for insert to authenticated
  with check (user_id = (select auth.uid()) and (select private.my_ipo_watch_count()) < 50);
