# MES Institute — Security & Compliance

## Authentication

- Supabase Auth (email + password; mobile OTP behind the `auth.mobile_otp` flag until an SMS provider is
  configured). Sessions live in HTTP-only cookies managed by `@supabase/ssr`; `src/proxy.ts` refreshes them.
- Server code never trusts the cookie alone: `getAccess()` calls `supabase.auth.getUser()` (validated by
  Supabase Auth) before reading `my_access()`.
- Account creation is separate from course access: sign-up creates only a `students` row; access comes from
  `course_access` (free enrolment RPC, verified payment, eligibility approval or staff grant) or an active
  batch enrolment.
- Post-login redirects go through `safeNext()` (relative paths only — no open redirects).

- Sign-up confirmation and password-reset emails use Supabase's implicit flow (`src/lib/supabase/email-link.ts`):
  the session arrives in the URL fragment, which never reaches a server, and `/auth/confirm` stores it in the
  browser and strips it from the address bar. Links therefore work in any browser on the device that opens them
  (PKCE links only worked in the requesting browser). `/auth/callback` still handles PKCE/magic links.
- Next.js dev-mode Server Function logging is disabled (`logging.serverFunctions: false`) because it printed
  action arguments — including passwords — to the terminal.

## Authorization (defence in depth)

1. **Proxy** — optimistic redirect for `/academy` and `/admin` when signed out (UX only).
2. **Server** — every protected page/action/route calls `requireStudent()` or `requireStaff(permission)`.
3. **Database** — Row Level Security on every table. Students can only read their own rows; lessons and
   materials require `private.my_course_ids()`; quiz answers are never readable by students; orders,
   payments and refunds cannot be written by any client role; audit logs are append-only.

Privileged SQL lives in the `private` schema as `SECURITY DEFINER` functions with `search_path = ''`, exposed
through thin `SECURITY INVOKER` wrappers. Execute privileges are revoked from `public`/`anon`/`authenticated`
and granted explicitly. Anonymous users can execute exactly three functions (verified by query before
granting schema usage): `course_outline`, `submit_enquiry`, `verify_certificate`.

## Payments

- Amounts come from the database (`course_pricing`), never from the client.
- Checkout signature verified server-side (HMAC-SHA256 with the key secret, timing-safe compare) and the
  payment is re-fetched from Razorpay before fulfilment.
- Webhooks verified with `X-Razorpay-Signature`; idempotent via `payment_events` unique keys; fulfilment
  (`fulfil_order`) locks the order row and is safe to call twice.
- Unconfigured payments fail closed (HTTP 503 + a clear message); nothing is simulated.
- Magic Checkout's shipping-info callback (`/api/payments/magic/shipping-info`) must be public and
  unauthenticated per Razorpay. It reads no data and returns only a static "free digital access, no COD"
  answer; input is schema-validated and rate-limited. Amounts still come only from `course_pricing`, and the
  order's `line_items_total` must equal the charged amount or the order is not created.
- Promo codes: `promo_codes` is readable only by staff with `promotions.manage` (students cannot list codes).
  Students preview a code through `quote_promo_code`, which computes the discount in the database against the
  exact price, refuses with a generic "isn't valid" for unknown or inactive codes, and is throttled to 10
  attempts per 10 minutes per student. The order API re-quotes the code server-side before creating the order,
  at least ₹1 always stays payable, and a code's use is recorded only when `fulfil_order` confirms payment.

## Input validation, abuse and spam

- Zod schemas on every API route and server action; DB `CHECK` constraints mirror them (lengths, https-only
  URLs, slug format, amount/model consistency).
- Rate limiting: fixed window per client on enquiry/auth/payment/certificate endpoints. With the service-role key
  set, counts live in Postgres (`public.rate_limit_hit`, executable only by the service role; table in the
  unexposed `private` schema), so limits hold across every serverless instance; client keys are SHA-256 hashed, so
  no raw IP is stored. Without the key (or if the call fails) a per-instance in-memory window applies. Plus a
  per-contact limit inside `submit_enquiry` (3 per 15 minutes) and a per-student limit on promo-code quotes.
- Spam: hidden honeypot field (silently accepted, not stored), required consent, same-origin check on JSON POSTs.

## Secrets

- `.env*` files are git-ignored (except `.env.example`). Server secrets are only read in `env.server.ts`,
  which imports `server-only` so it can never be bundled for the browser.
- The service-role key is used only in `src/lib/supabase/admin.ts` callers (payment routes, staff invites).
- Voice-over provider keys (`SARVAM_API_KEY`, `ELEVENLABS_API_KEY`) are read only by `scripts/narration.mts` at
  build time; the website serves the resulting static clips and never sees the keys.

## HTTP hardening (`next.config.ts`)

CSP restricted to self + Supabase + Razorpay + analytics/pixel origins (scripts need `'unsafe-inline'` for
Next.js hydration without nonces), `X-Frame-Options: DENY` + `frame-ancestors 'none'`, `nosniff`,
strict referrer policy, Permissions-Policy, HSTS in production, `poweredByHeader: false`.

## Privacy

- Analytics (GA4, Meta Pixel) load only after explicit opt-in; essential cookies only by default.
- Enquiries store consent and timestamp. Legal pages are drafts pending legal review.

## Compliance and honest content

- Education only: no tips, calls, advisory, portfolio management or order execution. The Trading Lab uses
  simulated data and cannot place real orders.
- No claim of SEBI registration. MES Institute certificates state that they are not SEBI or NISM certifications.
- No invented prices, instructors, accreditation, outcomes, success metrics or testimonials. Stories are
  published only with consent and verified enrolment.
- Excluded by requirement: WhatsApp features and AI support/assistants.
- Chart pattern lessons are labelled as simulated, illustrative data; targets are described as reference levels,
  not forecasts; the player labels the narration "AI voice" whenever a generated clip is playing.

## Known items before launch

- Enable leaked-password protection in Supabase Auth (advisor warning).
- Configure custom SMTP (required for real student emails) and an SMS provider (for OTP).
- Set `SUPABASE_SERVICE_ROLE_KEY` in production: it activates the shared rate limiter (as well as payments and staff invites).
- Legal pages require review by counsel.
