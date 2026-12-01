# MES Institute — Deployment

Target: **Vercel** (Next.js 16) + **Supabase** (project `mes-institute`, ap-south-1).
Status on 2026-11-20: verified locally with a production build. **Not deployed** — deployment waits for
review and production credentials (see the launch checklist).

## 1. Prerequisites

- Node.js 22 LTS (this repo used a project-local copy in `.tools/`, which is git-ignored).
- A Vercel project linked to this repository; framework preset **Next.js**; build command `npm run build`.
- Supabase project `mes-institute` with migrations from `supabase/migrations/` applied (already applied on 2026-11-20).

## 2. Environment variables (Vercel → Project → Settings → Environment Variables)

Copy `.env.example`. Required:

| Variable | Scope | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | all | `https://qyyisouaercgusqmzuag.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | all | Publishable key (`sb_publishable_…`) |
| `NEXT_PUBLIC_SITE_URL` | production | `https://mesinstitute.com`. Leave unset for Preview: each preview falls back to its own deployment URL (`NEXT_PUBLIC_VERCEL_URL`) |
| `SUPABASE_SERVICE_ROLE_KEY` | server | Required for payments, webhooks, staff invites and IPO alert emails. Never expose to the client |
| `UPSTOX_ANALYTICS_TOKEN` | server | IPO Alerts page data (Upstox read-only Analytics Token, valid 1 year). Without it `/ipo` shows "unavailable" |
| `CRON_SECRET` | production | Any long random string. Vercel Cron sends it to `/api/cron/ipo-alerts` (daily, about 08:00 IST) |

Optional integrations (each feature stays disabled until configured): Razorpay (`RAZORPAY_*`), Bunny Stream, Resend, MSG91, CRM webhook, analytics IDs, market data,
Google Calendar. See `INTEGRATIONS.md`.

## 2a. Domain and email (mesinstitute.com)

DNS is managed at Hostinger (nameservers `ns1/ns2.dns-parking.com`). Keep Hostinger as the DNS host. Moving the
nameservers to Vercel would drop the Google Workspace mail records.

As of 24 November 2026, `mesinstitute.com` served the **MES Option Intelligence Platform** (Netlify), `www` pointed to
Bolt hosting, and mail used Google Workspace (`MX 1 SMTP.GOOGLE.com`). Decision: MES Institute takes the main domain;
the options platform moves to a subdomain (e.g. `options.mesinstitute.com`) **before** launch day.

Both hostnames are already added to the Vercel project (`www` redirects 308 to the main domain). They show "Invalid
Configuration" until launch day, which is expected.

**Email sending (Resend) — can be done now; does not affect the current site or Google mail**

1. **Done 24 Nov 2026: domain verified in Resend (region Tokyo, Resend Forge).** Records added in Hostinger:
   `TXT resend._domainkey → p=…` (DKIM), `CNAME send → send.forge.rmta.net`,
   `CNAME rsend → rsend-apne1.forge.rmta.net`, `TXT _dmarc → v=DMARC1; p=none;`. "Receiving" is off, and the root
   `MX` record (Google Workspace) was not changed.
2. Create a Resend API key with *Sending access* restricted to `mesinstitute.com`.
3. **Done 24 Nov 2026:** Supabase → Auth → SMTP Settings → custom SMTP on: host `smtp.resend.com`, port `465`,
   username `resend`, password = Resend key "Supabase Auth SMTP", sender `no-reply@mesinstitute.com`, sender name
   `MES Institute`. Redirect URLs added: `https://mesinstitute.com/**`, `https://*-ai-1509.vercel.app/**`,
   `http://localhost:3000/**`. Site URL is still `http://localhost:3000`; change it to `https://mesinstitute.com` on
   launch day. Custom SMTP raises the auth email limit to 30 per hour (Auth → Rate Limits).
   **Verified 24 Nov 2026:** a password-reset email was sent to the super-admin account, delivered, and the link
   opened the preview's `/auth/confirm` → `/reset-password` flow; the new password works.
4. Vercel → mes-institute → Settings → Environment Variables: add `RESEND_API_KEY` (Sensitive; Production and Preview),
   then redeploy. `EMAIL_FROM` is already set to `MES Institute <no-reply@mesinstitute.com>`. This key is for the
   site's own notifications (e.g. enquiries); auth emails go through Supabase SMTP and don't need it.

**Launch day — replaces the current site**

| Host | Type | Remove | Add |
|---|---|---|---|
| `@` | A | `75.2.60.5` (Netlify) | `216.198.79.1` and `64.29.17.1` |
| `www` | CNAME | `site-dns.bolt.host` | `2b5e12e52af6448a.vercel-dns-017.com` |

Then deploy to production (`vercel deploy --prod`), set Supabase → Auth → URL Configuration → Site URL to
`https://mesinstitute.com`, and check with `vercel domains verify mesinstitute.com --scope ai-1509`.

## 2b. 30-Day Bootcamp content and challenge log

- Migration `20261124111224_web_trading_challenge.sql` (applied 24 Nov 2026) adds the challenge log:
  - tables `trading_challenges` and `challenge_entries`, written only through RPCs;
  - course settings `challenge_days`, `challenge_max_risk_pct`, `challenge_min_rr` and `certificate_requires_challenge`;
  - the `module.challenge` feature flag.
- Students use Academy → Challenge. Staff read logs in Admin → Challenge Logs (permission `students.view`).
  Students trade in their own broker accounts; the site never places, routes or suggests orders.
- Draft lessons and quizzes live in `content/bootcamp/`. The style guide is `STYLE.md` and the review checklist is
  `REVIEW.md`. Load them with `node scripts/bootcamp-content.mjs sql out.sql` and run the output in the Supabase SQL
  editor. Everything loads as Draft; publish each item after the instructor's review.
  When copying the SQL on a Mac, use `LANG=en_US.UTF-8 pbcopy < out.sql`. Without it the clipboard garbles ₹ and →.
  After loading, `node scripts/bootcamp-content.mjs hashes` prints fingerprints to compare with `md5(body)` in the
  database. Loaded and verified on 24 Nov 2026: 8 modules, 32 lessons, 9 quizzes, all as drafts.

## 3. Supabase configuration (dashboard)

1. **Auth → URL configuration:** Site URL `https://mesinstitute.com`; redirect URLs
   `https://mesinstitute.com/**`, `https://*-<team>.vercel.app/**` (previews; the team slug is `ai-1509` today),
   `http://localhost:3000/**`. Both `/auth/callback` (PKCE) and `/auth/confirm` (email links) must be allowed.
2. **Auth → SMTP:** configure a custom SMTP provider (e.g. Resend). The built-in Supabase mailer only
   delivers to project team members and is rate-limited, so student confirmation and reset emails will not
   reach real users without it.
3. **Auth → Providers → Phone:** enable and connect an SMS provider (e.g. MSG91/Twilio) before turning on the
   `auth.mobile_otp` feature flag.
4. **Auth → Password security:** enable leaked-password protection (flagged by the Supabase advisor).
5. **Storage:** bucket `materials` (private) already exists with access policies.

## 4. Payments go-live (Razorpay Magic Checkout)

Full Magic Checkout steps (activation, Custom platform, shipping-info URL, coupons) are in INTEGRATIONS.md.


1. Create test keys → set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` (server-only; the order API returns the key ID to the checkout).
2. Webhook: `https://mesinstitute.com/api/payments/webhook`, events `payment.captured`, `order.paid`; secret → `RAZORPAY_WEBHOOK_SECRET`.
3. Add a `one_time` price to a course in Admin → Courses → Pricing; enable the `module.payments` flag in Admin → Settings.
4. Run a test-mode purchase end to end; confirm order → payment → access in Admin → Payments; then switch to live keys.

## 5. Deploy

```bash
npm ci
npm run typecheck
npm test
npm run build
```

Then push. Since 30 Nov 2026 the Vercel project `mes-institute` (team `ai-1509`) is connected to the private
GitHub repo `irshadkhan269-glitch/mes-institute-v2`:

| Push to | Vercel builds | Who can open it |
|---|---|---|
| `main` or any other branch | a **preview** | anyone with the link (Vercel Authentication turned off 30 Nov 2026; previews send `X-Robots-Tag: noindex`) |
| `production` | **production**, served at `mesinstitute.com` | anyone (the public website) |

The production branch was moved from `main` to `production` on purpose, so day-to-day pushes never go live.
To launch, merge `main` into `production` (or change Settings → Environments → Production → Branch Tracking).
**Live on mesinstitute.com since 30 Nov 2026.** First production deployment that day (from `production`); the same
day the Hostinger DNS was switched from Netlify/Bolt to Vercel: `A @` → `216.198.79.1` and `64.29.17.1` (was
`75.2.60.5`, Netlify), `CNAME www` → `2b5e12e52af6448a.vercel-dns-017.com` (was `site-dns.bolt.host`). Email (Google MX,
Resend `send`/`resend._domainkey`/`_dmarc`) and every other subdomain were left unchanged. `www` redirects to the apex.
Production `NEXT_PUBLIC_SITE_URL` is `https://mesinstitute.com`. Search engines may index only mesinstitute.com: builds
whose site URL is another host mark every page noindex (`isPrimarySite()` in `src/lib/env.ts`), and `vercel.json` adds
`X-Robots-Tag: noindex` to every `*.vercel.app` request, so `https://mes-institute-bice.vercel.app` (same production build)
stays reachable but unindexed. Domain redirect: `www.mesinstitute.com` → `mesinstitute.com` (308); keep the apex as the
primary domain, because Supabase Auth's Site URL and redirect list use it.
Supabase → Auth → URL configuration: Site URL `https://mesinstitute.com`.

Without Git, deploy from the CLI. Always pass the target explicitly: a project's first CLI deployment
otherwise defaults to production.

```bash
vercel link --project mes-institute --scope ai-1509
vercel deploy --environment preview      # preview (public since 30 Nov 2026; noindex)
```

`.vercelignore` keeps `.env*` (except `.env.example`), `.tools`, `.claude` and build output out of the upload.
`vercel.json` pins `"framework": "nextjs"`: a project created from the CLI has no framework preset, and
without it Vercel serves only `public/`, so every page returns 404. It also pins `"regions": ["bom1"]` (Mumbai,
since 30 Nov 2026; the project default matches) so server code runs next to the Supabase database in ap-south-1
— previously `iad1` (Washington), which sent every database call across the world.

## 6. Post-deploy verification

- `/` hero renders (WebGL) and the stacked deck pins and releases cleanly; `/courses` lists the live catalogue.
- Register → confirmation email arrives → sign in → `/academy` loads.
- `/academy` and `/admin` redirect to `/login` when signed out; a student cannot open `/admin`.
- Submit one enquiry → it appears in Admin → Enquiries with channel *website*.
- `/api/payments/webhook` rejects unsigned requests (400/401).
- Supabase advisors (security + performance) show no new warnings.

## 7. Rollback

Vercel: promote the previous deployment. Database: migrations are additive; to roll back a feature, disable
its feature flag rather than dropping objects.
