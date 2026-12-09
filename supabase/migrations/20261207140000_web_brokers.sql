-- MES Institute web platform · migration 18
-- Broker Comparison + "Open Demat" taps.
--   • brokers       — one row per broker shown on /brokers (name, links, disclosure, publish state)
--   • broker_facts  — charges and facilities, one row per fact, each with its source and a verified flag
--   • broker_taps   — one row every time a signed-in visitor taps "Open Demat"; staff call and set the status
--   • broker_finder_runs — one row per finished Broker Finder quiz (answers and the shortlist shown)
--   • broker_reviews — visitor reviews of a broker, public only after staff approval
-- Additive only: no existing table, column, policy or function is changed.
-- A tap is NOT proof that an account was opened. Status is set by staff after they confirm with the person
-- or with the broker's own partner report.

insert into public.permissions (key, module, description) values
  ('brokers.manage', 'brokers', 'Manage the Broker Comparison pages: brokers, charges, facilities and links'),
  ('broker_taps.manage', 'brokers', 'See every Open Demat tap, assign it to staff and update its status')
on conflict (key) do nothing;
insert into public.role_permissions (role_key, permission_key) values
  ('admin', 'brokers.manage'), ('admin', 'broker_taps.manage')
on conflict do nothing;

-- ─── Tables ────────────────────────────────────────────────────────────────

create table public.brokers (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,59}$'),
  name text not null check (char_length(name) between 1 and 80),
  legal_name text check (legal_name is null or char_length(legal_name) <= 160),
  tagline text check (tagline is null or char_length(tagline) <= 200),
  -- The broker's own icon: an https URL on the broker's official site, or a file under /public ("/brokers/angel-one.svg").
  -- A new https host must also be added to img-src in next.config.ts.
  logo_url text check (logo_url is null or logo_url ~ '^(/[a-z0-9]|https://)'),
  official_url text not null check (official_url ~ '^https://'),
  -- Where "Open Demat" sends the visitor: the broker's own site or app link (the MES partner link when available).
  demat_url text not null check (demat_url ~ '^https://'),
  pricing_url text check (pricing_url is null or pricing_url ~ '^https://'),
  disclosure text check (disclosure is null or char_length(disclosure) <= 1000),
  status text not null default 'draft' check (status in ('draft', 'published')),
  sort_order integer not null default 100,
  verified_at timestamptz,
  verified_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index brokers_verified_by_idx on public.brokers (verified_by);

create table public.broker_facts (
  id uuid primary key default gen_random_uuid(),
  broker_id uuid not null references public.brokers (id) on delete cascade,
  -- traits = features used by the Broker Finder; value is yes / partial / no / unknown.
  category text not null check (category in ('charges', 'facilities', 'traits')),
  key text not null check (key ~ '^[a-z0-9][a-z0-9_]{1,59}$'),
  label text not null check (char_length(label) between 1 and 80),
  value text not null check (char_length(value) between 1 and 300),
  sort_order integer not null default 100,
  source_url text check (source_url is null or source_url ~ '^https://'),
  -- false = draft figure: the public site shows "see the broker's pricing page" instead of the value.
  verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint broker_facts_once unique (broker_id, key)
);

create table public.broker_taps (
  id uuid primary key default gen_random_uuid(),
  broker_id uuid not null references public.brokers (id) on delete restrict,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  lead_id uuid references public.leads (id) on delete set null,
  status text not null default 'new' check (status in ('new', 'called', 'account_opened', 'not_opened', 'not_reachable')),
  assigned_to uuid references public.profiles (id) on delete set null,
  note text check (note is null or char_length(note) <= 500),
  handled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index broker_taps_broker_id_idx on public.broker_taps (broker_id, created_at desc);
create index broker_taps_user_id_idx on public.broker_taps (user_id, created_at desc);
create index broker_taps_status_idx on public.broker_taps (status, created_at desc);
create index broker_taps_assigned_to_idx on public.broker_taps (assigned_to);
create index broker_taps_lead_id_idx on public.broker_taps (lead_id);

create trigger brokers_touch before update on public.brokers for each row execute function public.touch_updated_at();
create trigger broker_facts_touch before update on public.broker_facts for each row execute function public.touch_updated_at();
create trigger broker_taps_touch before update on public.broker_taps for each row execute function public.touch_updated_at();
create trigger audit_brokers after insert or update or delete on public.brokers for each row execute function private.audit_row();
create trigger audit_broker_facts after insert or update or delete on public.broker_facts for each row execute function private.audit_row();
create trigger audit_broker_taps after update on public.broker_taps for each row execute function private.audit_row();

-- ─── Row Level Security ────────────────────────────────────────────────────

alter table public.brokers enable row level security;
alter table public.broker_facts enable row level security;
alter table public.broker_taps enable row level security;

revoke all on public.brokers, public.broker_facts, public.broker_taps from anon, authenticated;
grant select on public.brokers, public.broker_facts to anon;
grant select, insert, update, delete on public.brokers, public.broker_facts to authenticated;
grant select on public.broker_taps to authenticated;
grant insert (broker_id) on public.broker_taps to authenticated;
grant update (status, assigned_to, note, handled_at, lead_id) on public.broker_taps to authenticated;

-- Visitors read published brokers and their facts; brokers.manage reads and writes everything.
create policy "read published brokers" on public.brokers for select to anon, authenticated
  using (status = 'published' or (select private.has_permission('brokers.manage')));
create policy "brokers.manage insert brokers" on public.brokers for insert to authenticated
  with check ((select private.has_permission('brokers.manage')));
create policy "brokers.manage update brokers" on public.brokers for update to authenticated
  using ((select private.has_permission('brokers.manage'))) with check ((select private.has_permission('brokers.manage')));
create policy "brokers.manage delete brokers" on public.brokers for delete to authenticated
  using ((select private.has_permission('brokers.manage')));

create policy "read facts of published brokers" on public.broker_facts for select to anon, authenticated
  using (
    exists (select 1 from public.brokers b where b.id = broker_id and b.status = 'published')
    or (select private.has_permission('brokers.manage'))
  );
create policy "brokers.manage insert facts" on public.broker_facts for insert to authenticated
  with check ((select private.has_permission('brokers.manage')));
create policy "brokers.manage update facts" on public.broker_facts for update to authenticated
  using ((select private.has_permission('brokers.manage'))) with check ((select private.has_permission('brokers.manage')));
create policy "brokers.manage delete facts" on public.broker_facts for delete to authenticated
  using ((select private.has_permission('brokers.manage')));

-- Taps: a signed-in person records their own tap on a published broker (at most 20 a day, so a script cannot
-- flood the call list). They can see their own taps. Staff see taps assigned to them; broker_taps.manage sees all.
create policy "record own broker tap" on public.broker_taps for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.brokers b where b.id = broker_id and b.status = 'published')
    and (select count(*) from public.broker_taps t
         where t.user_id = (select auth.uid()) and t.created_at > now() - interval '1 day') < 20
  );
create policy "read own, assigned or all broker taps" on public.broker_taps for select to authenticated
  using (
    user_id = (select auth.uid())
    or assigned_to = (select auth.uid())
    or (select private.has_permission('broker_taps.manage'))
  );
-- The assigned member of staff can update the tap but cannot hand it to someone else; managers can do both.
create policy "update assigned or managed broker taps" on public.broker_taps for update to authenticated
  using (assigned_to = (select auth.uid()) or (select private.has_permission('broker_taps.manage')))
  with check (assigned_to = (select auth.uid()) or (select private.has_permission('broker_taps.manage')));

-- Broker Finder: a signed-in person's answers and the shortlist they were shown, for the MES team to follow up.
create table public.broker_finder_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  answers jsonb not null check (jsonb_typeof(answers) = 'object' and pg_column_size(answers) < 4000),
  shortlist jsonb not null check (jsonb_typeof(shortlist) = 'array' and pg_column_size(shortlist) < 4000),
  created_at timestamptz not null default now()
);
create index broker_finder_runs_user_id_idx on public.broker_finder_runs (user_id, created_at desc);

alter table public.broker_finder_runs enable row level security;
revoke all on public.broker_finder_runs from anon, authenticated;
grant select on public.broker_finder_runs to authenticated;
grant insert (answers, shortlist) on public.broker_finder_runs to authenticated;

create policy "save own finder run" on public.broker_finder_runs for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (select count(*) from public.broker_finder_runs r
         where r.user_id = (select auth.uid()) and r.created_at > now() - interval '1 day') < 20
  );
create policy "read own or all finder runs" on public.broker_finder_runs for select to authenticated
  using (user_id = (select auth.uid()) or (select private.has_permission('broker_taps.manage')));

-- Visitor reviews of a broker. A review is shown on the site only after staff set status = 'approved'.
create table public.broker_reviews (
  id uuid primary key default gen_random_uuid(),
  broker_id uuid not null references public.brokers (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  display_name text not null check (char_length(display_name) between 2 and 60),
  body text not null check (char_length(body) between 20 and 1500),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index broker_reviews_broker_idx on public.broker_reviews (broker_id, status, created_at desc);
create index broker_reviews_user_idx on public.broker_reviews (user_id, created_at desc);
create trigger broker_reviews_touch before update on public.broker_reviews for each row execute function public.touch_updated_at();
create trigger audit_broker_reviews after update or delete on public.broker_reviews for each row execute function private.audit_row();

alter table public.broker_reviews enable row level security;
revoke all on public.broker_reviews from anon, authenticated;
-- The public never reads who wrote a review (user_id), only the name they chose to show.
grant select (id, broker_id, rating, display_name, body, status, created_at) on public.broker_reviews to anon, authenticated;
grant select (user_id, reviewed_by, reviewed_at, updated_at) on public.broker_reviews to authenticated;
grant insert (broker_id, rating, display_name, body) on public.broker_reviews to authenticated;
grant update (status, reviewed_by, reviewed_at) on public.broker_reviews to authenticated;
grant delete on public.broker_reviews to authenticated;

create policy "read approved reviews" on public.broker_reviews for select to anon, authenticated
  using (status = 'approved' or user_id = (select auth.uid()) or (select private.has_permission('brokers.manage')));
create policy "write own review" on public.broker_reviews for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (select count(*) from public.broker_reviews r
         where r.user_id = (select auth.uid()) and r.created_at > now() - interval '1 day') < 5
  );
create policy "staff moderate reviews" on public.broker_reviews for update to authenticated
  using ((select private.has_permission('brokers.manage'))) with check ((select private.has_permission('brokers.manage')));
create policy "staff delete reviews" on public.broker_reviews for delete to authenticated
  using ((select private.has_permission('brokers.manage')));

-- ─── Seed: the four launch brokers ─────────────────────────────────────────
-- Links are the brokers' official sites until the MES partner links are supplied.
-- Every fact is a DRAFT (verified = false) taken from the broker's own published pages on 7 Dec 2026;
-- the MES team confirms each one in /admin/brokers before it is shown on the public site.

insert into public.brokers (slug, name, tagline, logo_url, official_url, demat_url, pricing_url, status, sort_order) values
  ('angel-one', 'Angel One', 'Full-service broker with flat-fee pricing', '/brokers/angel-one.png', 'https://www.angelone.in/', 'https://www.angelone.in/', 'https://www.angelone.in/pricing', 'published', 10),
  ('upstox', 'Upstox', 'Discount broker with a flat fee per order', 'https://upstox.com/marketing-page-assets/favicon/favicon-196x196.png', 'https://upstox.com/', 'https://upstox.com/', 'https://upstox.com/brokerage-charges/', 'published', 20),
  ('dhan', 'Dhan', 'Online broker built for active traders and long-term investors', 'https://dhan.co/favicon.png', 'https://dhan.co/', 'https://dhan.co/', 'https://dhan.co/pricing', 'published', 30),
  ('lemonn', 'Lemonn', 'Stocks, mutual funds, IPOs and F&O in one app', '/brokers/lemonn.png', 'https://lemonn.co.in/', 'https://lemonn.co.in/', 'https://lemonn.co.in/calculators/brokerage-calculator', 'published', 40)
on conflict (slug) do nothing;

insert into public.broker_facts (broker_id, category, key, label, value, sort_order, source_url)
select b.id, f.category, f.key, f.label, f.value, f.sort_order, f.source_url
from (values
  ('angel-one', 'charges', 'account_opening', 'Account opening', '₹0', 10, 'https://www.angelone.in/pricing'),
  ('angel-one', 'charges', 'amc', 'Demat AMC', 'See the official pricing page', 20, 'https://www.angelone.in/pricing'),
  ('angel-one', 'charges', 'equity_delivery', 'Equity delivery', 'Lower of ₹20 or 0.1% per executed order (a minimum applies)', 30, 'https://www.angelone.in/angel-one-brokerage-charges'),
  ('angel-one', 'charges', 'equity_intraday', 'Equity intraday', 'Lower of ₹20 or 0.1% per executed order (a minimum applies)', 40, 'https://www.angelone.in/angel-one-brokerage-charges'),
  ('angel-one', 'charges', 'fno', 'Futures and options', '₹20 per executed order', 50, 'https://www.angelone.in/pricing'),
  ('upstox', 'charges', 'account_opening', 'Account opening', '₹0', 10, 'https://upstox.com/brokerage-charges/'),
  ('upstox', 'charges', 'amc', 'Demat AMC', '₹0 in the first year for new customers; see the official page for later years', 20, 'https://upstox.com/brokerage-charges/'),
  ('upstox', 'charges', 'equity_delivery', 'Equity delivery', 'Up to ₹20 per order', 30, 'https://upstox.com/brokerage-charges/'),
  ('upstox', 'charges', 'equity_intraday', 'Equity intraday', 'Up to ₹20 per order', 40, 'https://upstox.com/brokerage-charges/'),
  ('upstox', 'charges', 'fno', 'Futures and options', 'Up to ₹20 per order', 50, 'https://upstox.com/brokerage-charges/'),
  ('dhan', 'charges', 'account_opening', 'Account opening', '₹0', 10, 'https://dhan.co/calculators/brokerage-calculator/'),
  ('dhan', 'charges', 'amc', 'Demat AMC', '₹0', 20, 'https://dhan.co/calculators/brokerage-calculator/'),
  ('dhan', 'charges', 'equity_delivery', 'Equity delivery', '₹0 brokerage', 30, 'https://dhan.co/pricing'),
  ('dhan', 'charges', 'equity_intraday', 'Equity intraday', 'See the official pricing page', 40, 'https://dhan.co/pricing'),
  ('dhan', 'charges', 'fno', 'Futures and options', 'Options: flat ₹20 per executed order. Futures: see the official pricing page', 50, 'https://dhan.co/pricing'),
  ('lemonn', 'charges', 'account_opening', 'Account opening', '₹0', 10, 'https://lemonn.co.in/'),
  ('lemonn', 'charges', 'amc', 'Demat AMC', 'See the official pricing page', 20, 'https://lemonn.co.in/'),
  ('lemonn', 'charges', 'equity_delivery', 'Equity delivery', '₹20 per executed order', 30, 'https://lemonn.co.in/calculators/brokerage-calculator'),
  ('lemonn', 'charges', 'equity_intraday', 'Equity intraday', '₹20 per executed order', 40, 'https://lemonn.co.in/calculators/brokerage-calculator'),
  ('lemonn', 'charges', 'fno', 'Futures and options', '₹20 per executed order', 50, 'https://lemonn.co.in/calculators/brokerage-calculator'),
  ('angel-one', 'facilities', 'segments', 'What you can trade', 'Stocks, F&O, commodities, currency, mutual funds, IPOs', 10, 'https://www.angelone.in/pricing'),
  ('upstox', 'facilities', 'segments', 'What you can trade', 'Stocks, F&O, commodities, currency, mutual funds, IPOs', 10, 'https://upstox.com/brokerage-charges/'),
  ('dhan', 'facilities', 'segments', 'What you can trade', 'Stocks, ETFs, F&O, commodities, currency, IPOs', 10, 'https://dhan.co/pricing'),
  ('lemonn', 'facilities', 'segments', 'What you can trade', 'Stocks, F&O, mutual funds, IPOs', 10, 'https://lemonn.co.in/')
) as f(slug, category, key, label, value, sort_order, source_url)
join public.brokers b on b.slug = f.slug
on conflict (broker_id, key) do nothing;

-- Draft features for the Broker Finder (verified = false). Missing rows count as "unknown".
insert into public.broker_facts (broker_id, category, key, label, value, sort_order, source_url)
select b.id, 'traits', f.key, f.label, f.value, f.sort_order, f.source_url
from (values
  ('angel-one', 'delivery_free', 'Zero brokerage on equity delivery', 'no', 10, 'https://www.angelone.in/angel-one-brokerage-charges'),
  ('angel-one', 'amc_free', 'No demat AMC', 'no', 20, 'https://www.angelone.in/pricing'),
  ('angel-one', 'mutual_funds', 'Mutual funds', 'yes', 30, 'https://www.angelone.in/'),
  ('angel-one', 'commodities', 'Commodity trading', 'yes', 40, 'https://www.angelone.in/pricing'),
  ('angel-one', 'currency', 'Currency trading', 'yes', 50, 'https://www.angelone.in/pricing'),
  ('angel-one', 'mtf', 'Margin Trading Facility (MTF)', 'yes', 60, 'https://www.angelone.in/pricing'),
  ('angel-one', 'tradingview_charts', 'TradingView charts', 'yes', 70, 'https://www.angelone.in/tradingview'),
  ('angel-one', 'api_access', 'Trading API for algo and automation', 'yes', 80, 'https://www.angelone.in/platform-and-tools'),
  ('angel-one', 'research_advisory', 'Research and stock recommendations', 'yes', 90, 'https://www.angelone.in/products-and-services'),
  ('upstox', 'delivery_free', 'Zero brokerage on equity delivery', 'no', 10, 'https://upstox.com/brokerage-charges/'),
  ('upstox', 'amc_free', 'No demat AMC', 'partial', 20, 'https://upstox.com/brokerage-charges/'),
  ('upstox', 'mutual_funds', 'Mutual funds', 'yes', 30, 'https://upstox.com/brokerage-charges/'),
  ('upstox', 'commodities', 'Commodity trading', 'yes', 40, 'https://upstox.com/pricing'),
  ('upstox', 'currency', 'Currency trading', 'yes', 50, 'https://upstox.com/pricing'),
  ('upstox', 'mtf', 'Margin Trading Facility (MTF)', 'yes', 60, 'https://upstox.com/plus/'),
  ('upstox', 'tradingview_charts', 'TradingView charts', 'yes', 70, 'https://upstox.com/tradingview-chart/'),
  ('upstox', 'api_access', 'Trading API for algo and automation', 'yes', 80, 'https://upstox.com/plus/'),
  ('dhan', 'delivery_free', 'Zero brokerage on equity delivery', 'yes', 10, 'https://dhan.co/pricing'),
  ('dhan', 'amc_free', 'No demat AMC', 'yes', 20, 'https://dhan.co/calculators/brokerage-calculator/'),
  ('dhan', 'mutual_funds', 'Mutual funds', 'yes', 30, 'https://dhan.co/trading-app/'),
  ('dhan', 'commodities', 'Commodity trading', 'yes', 40, 'https://dhan.co/tradingview/'),
  ('dhan', 'mtf', 'Margin Trading Facility (MTF)', 'yes', 60, 'https://dhan.co/ai-info/'),
  ('dhan', 'tradingview_charts', 'TradingView charts', 'yes', 70, 'https://dhan.co/tradingview/'),
  ('dhan', 'api_access', 'Trading API for algo and automation', 'yes', 80, 'https://www.chittorgarh.com/broker/dhan/trading_software_review/176/'),
  ('lemonn', 'delivery_free', 'Zero brokerage on equity delivery', 'no', 10, 'https://lemonn.co.in/calculators/brokerage-calculator'),
  ('lemonn', 'mutual_funds', 'Mutual funds', 'yes', 30, 'https://lemonn.co.in/stock-market-app-and-review'),
  ('lemonn', 'mtf', 'Margin Trading Facility (MTF)', 'yes', 60, 'https://apps.apple.com/in/app/lemonn-trade-invest-in-stock/id6474676842'),
  ('lemonn', 'tradingview_charts', 'TradingView charts', 'yes', 70, 'https://lemonn.co.in/tradingview'),
  ('lemonn', 'research_advisory', 'Research and stock recommendations', 'yes', 90, 'https://lemonn.co.in/trading-app')
) as f(slug, key, label, value, sort_order, source_url)
join public.brokers b on b.slug = f.slug
on conflict (broker_id, key) do nothing;
