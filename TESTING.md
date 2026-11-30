# MES Institute — Testing

Test run: 2026-11-20, local machine (macOS arm64, Node 22.23.5), Chromium-based built-in browser,
live Supabase project `mes-institute`.

## Automated

| Check | Command | Result |
|---|---|---|
| Type-check | `npm run typecheck` | **Pass** — 0 errors |
| Lint | `npx eslint src` | **Pass** — 0 problems |
| Unit tests | `npm test` | **Pass** — 126 tests in 12 files (2026-11-21) |
| Production build | `npm run build` | **Pass** — `/`, `/courses`, `/live-classes` static with 5-min ISR; `/chart-patterns` + `/trading-lab/simulator` static, all 8 pattern pages SSG; 59 pages (2026-11-21) |

Unit test coverage: redirect safety (`safeNext`), INR formatting, RPC error mapping, rate limiter,
deterministic market-data generator, Trading Lab indicators (SMA/EMA/RSI), Razorpay payment/webhook
signature verification and order idempotency keys, Bunny Stream signed tokens, ICS calendar generation,
live-class join windows.

## Database & security (live project)

| Test | Result |
|---|---|
| Anonymous REST: published courses, modules, pricing, eligibility, open batches readable | Pass |
| Anonymous REST: `leads`, `lessons`, `students`, `questions` denied/empty; `fulfil_order` denied | Pass |
| Only `course_outline`, `submit_enquiry`, `verify_certificate` executable by anon (catalogued before granting schema usage) | Pass |
| Signed-in student REST: sees only own `students` row; `leads`, staff `profiles`, `questions`, `orders`, `audit_logs` empty | Pass |
| Student cannot self-grant `course_access` (403 RLS violation) | Pass |
| Student visiting `/admin` is redirected to `/academy`; signed-out `/academy/*`, `/admin/*` → `/login?next=…` | Pass |
| Quiz answer key never present in the student's page HTML | Pass |
| `claim_certificate` refused before criteria met; issued after 6/6 lessons + final quiz passed | Pass |
| Public certificate verification: valid number → issued; unknown number → not found | Pass |
| Supabase security advisor | 2 expected notices (service-role-only table; leaked-password protection toggle) |
| Supabase performance advisor | FK indexes added; remaining notices documented in DATABASE.md |

## End-to-end (browser, temporary test accounts — created with the owner's approval, then deleted)

| Flow | Result |
|---|---|
| Student sign-in (email + password), redirect to `?next` | Pass |
| New account shows "not enrolled yet" (account ≠ course access) | Pass |
| Enrol page discloses fee, eligibility, delivery, access period and certificate terms before any action | Pass |
| Seat request for the open batch → "Seat requested" + cancel option | Pass |
| Admin sign-in → overview KPIs from live data | Pass |
| Admin → Enrolments: confirm the test request only (other rows untouched) → student gains access | Pass |
| Admin → Assessments: create, add 2 questions, publish | Pass (after fix, see below) |
| Student dashboard shows course, progress 0/6, next live class from the batch schedule | Pass |
| Lesson page: complete & continue → next lesson; progress 1/6 persisted | Pass |
| Quiz attempt 1: 50% < 60% pass mark → "not passed", answers withheld, attempts left 2 | Pass |
| Quiz attempt 2: 100% → passed, answer review shown | Pass |
| Live classes: batch, IST calendar, ICS download (valid `text/calendar`, 1 event) | Pass |
| Printable certificate shows number, name, course, date, verify URL, "Not a SEBI or NISM certification" | Pass |
| Sign-out (student and admin) | Pass |
| Cleanup: test users, progress, attempts, quiz, certificate, enrolment, generated CRM lead and test audit rows deleted; data back to 3 students / 10 leads / 3 enrolments | Pass |

### Bugs found and fixed during testing

1. **Admin edit forms showed stale values after saving** (React 19 resets uncontrolled forms; `<select>`
   ignores updated defaults) — a second save could silently revert a field. Fixed once in
   `components/admin/forms.tsx` (remount on successful save) and re-verified.
2. **Login password field had no accessible name** (link inside the label) — fixed and re-verified.
3. **Quiz options announced as "0", "1", "2"** — explicit `id`/`htmlFor` added; re-verified with option text.
4. **Admin sign-out button unnamed on phones** — `aria-label` added.
5. **Mobile stacked cards**: sticky stacking hid the lower half of tall cards → replaced with an accessible accordion.
6. **Hero copy collided with the chart on short laptops (1280×720)** → short-viewport type scale.
7. **CRM forwarding adapter was not called by the enquiry API** → wired with `after()`.

## Razorpay Magic Checkout (pre-activation checks)

| Test | Result |
|---|---|
| Line items: one item per course, `offer_price` = charged amount, list price only when higher, `line_items_total` = amount | Pass (unit tests) |
| Adapter refuses an order whose `line_items_total` differs from the amount | Pass (code path) |
| `/api/payments/magic/shipping-info` POST (Razorpay-style body), GET, malformed body → every address serviceable, `shipping_fee` 0, `cod` false | Pass |
| Payment endpoints without keys: order 401 (no session), webhook 503 | Pass |
| CSP allows Razorpay frames (`*.razorpay.com`) and images (`cdn.razorpay.com`) | Pass (response header) |
| Real Magic Checkout purchase in test mode | **Not tested** — no keys; Magic Checkout not yet activated on the account |

## Launch readiness, promo codes and Practice Simulator (2026-11-21)

| Test | Result |
|---|---|
| Shared rate limiter (DB): anon/authenticated cannot execute or read; service role can; limit 2 → 3rd call refused with retry 60 s; test row removed | Pass |
| Limiter in the app: async everywhere it's used; in-memory fallback without a service-role key; client part of keys hashed (unit tests) | Pass |
| Reordering as a simulated Instructor (rolled-back transaction): lesson moved 2 → 1; module reorder refused ("Not allowed"); account unchanged afterwards | Pass |
| Enquiry form end to end in the browser: thank-you + reference, API 200, lead + activity in the CRM; test lead deleted (leads back to 10) | Pass |
| Accessibility sweep (home, chart patterns, pattern detail, Trading Lab, course, register, help, contact): unnamed controls, missing alt/labels, duplicate ids, heading order, positive tabindex, landmarks | Pass after fixing a duplicate logo gradient id (header + footer) |
| Client JavaScript: largest chunk is the homepage 3D scene (313 KB gzip, loaded only there, after first paint); others ≤ 69 KB gzip | Reviewed |
| Promo codes (rolled-back SQL as a simulated student): students see 0 codes and can't insert; percent code case-insensitive (₹10,000 → ₹8,000); oversized flat code capped to leave ₹1; expired / not started / wrong course / below minimum / inactive / unknown / malformed refused; 11th quote in 10 min rate-limited | Pass |
| Promo fulfilment (rolled back): first fulfil records exactly one redemption + grants access; second fulfil idempotent; one-use code then "exhausted" | Pass |
| Promo helpers + Magic Checkout line items with a discount (unit tests) | Pass |
| Admin Promotions page and enrol-page promo box in the browser | **Not tested** — needs staff and student sessions (no test accounts created) |
| Auth links: Supabase logs showed reset links opened on another device (never reached this server) and PKCE links tied to one browser; new `/auth/confirm` shows clear errors for expired / missing-token links (checked in the browser); dev log no longer prints action arguments (checked) | Pass — full reset round trip pending the owner's email |
| Practice Simulator engine: next-open fills, stop/target, gap fills, stop-first ties, shorts, R-multiples, manual close, exits editing, sizing, stats, CSV, deterministic 5-paisa scenarios (14 unit tests) | Pass |
| Practice Simulator in the browser: risk sizing (1% → 60 shares), order filled at the next open, position lines, stop hit → journal row (−1.00R) with note, stats + equity curve, progress saved; phone layout without overflow | Pass |

## Chart Pattern Library (2026-11-21)

| Test | Result |
|---|---|
| Unit: content integrity for all 8 patterns (anchors span the chart, reveals ordered and end full, every annotation shown exactly once and inside the chart, narration on every chapter, no promises/excluded features) | Pass |
| Unit: candles deterministic and well-formed; peaks/troughs land exactly on anchors; path never overshoots; timeline/chapter mapping, reading-pace and clip-length durations, frames, reduced-motion jumps | Pass |
| Routes: `/chart-patterns`, all 8 detail pages 200; unknown slug 404; sitemap lists all 9 | Pass |
| Player (1440×900): poster → play → chapters advance in real time; neckline spotlight; end card with "Next" | Pass |
| Player (375×812): captions under the chart, chapter line, controls wrap cleanly, no horizontal overflow; ← → chapter keys | Pass |
| Kokoro voice-over: 41/41 clips (`af_heart`, 284 s, AAC 24 kHz mono ≈ 64 kbps, 2.5 MB); regeneration of one lesson reproduces the same lengths | Pass |
| Browser: "AI voice" label, mute button, clip-to-clip hand-off, lesson clock = chapter start + audio time, totals from manifest durations | Pass |
| Music bed render: 62.61 s stereo, loop seam step 0.014, even level per 8-bar section (−14.6/−14.4/−14.4 dBFS), low end 34% / mids 65% after rebalancing (first render was 76% below 250 Hz — fixed) | Pass |
| Music in the player (Web Audio): context running, loop 0–62.609 s, gain 0.07 under the voice → 0.13 between lines → 0.07; pause fades to 0; toggle off = no music on play; toggle on mid-lesson starts it; preference saved | Pass |
| Unit: every chapter has a clip on disk with a length; music levels ordered and loop = 24 bars | Pass |
| Listening review of voice and music | **Not done** — needs a human listener |
| ElevenLabs / Sarvam AI generation | Not tested — no key |
| Bug fixed: clicking the poster's play icon bubbled to the picture's click-to-pause and stopped playback immediately | Fixed |

## Hero redesign (2026-11-20)

| Test | Result |
|---|---|
| First screen (production build): headline, next-batch badge ("Starts 2 Dec 2026" from the open batch), CTAs visible with no load animation; scene with half the chart lit | Pass (1440×900) |
| Scroll 50% / 98% of the pin: chart lights past→present, MA line traces, camera dollies; chart stays above the headline | Pass |
| Phone 375×812 (low tier, no post-processing): lit chart above readable copy | Pass |
| No console errors in the production build | Pass |

## Scroll-driven hero & deck (2026-11-20, earlier iteration)

| Test | Result |
|---|---|
| Hero at scroll 0: only environment + "Scroll to enter the market" cue; headline hidden | Pass (1440×900) |
| Hero pinned while scrolling; 33% candles rising, 60% headline revealed, 80% CTAs + meta in | Pass |
| Scrolling back to top reverses (candles sink, headline hides, cue returns) | Pass |
| Phone (375×812): hero mid-intro renders candles + MA line; deck pinned (strip 61px, compact) | Pass |
| Pane size 800×600: deck pinned (strip 44px, compact), visuals fit via container queries | Pass |
| No horizontal overflow at 375 / 800 px | Pass |

## Visual review (screenshots)

Desktop 1440×900 and 1280×720, mobile 375×812: hero final composition, stacked deck (pinned states 1 and 3),
approach, flagship (live data), trust, closing CTA, footer; Courses, course detail, Trading Lab, About, Contact,
login, academy dashboard/course/lesson/quiz/live/certificate, admin overview/enrolments/assessments/settings/
courses/students. No horizontal overflow at 375px (scrollWidth = clientWidth).

## Performance (production build, local)

| Metric | Value | Notes |
|---|---|---|
| TTFB | 17 ms | Local server; not representative of Vercel edge latency |
| CLS | 0.001–0.002 | Hero + stacked deck |
| LCP (returning visitor) | ~1.0 s | Intro shortened to 1 s after first visit |
| LCP (first visit) | ≈ 3.1–3.4 s **by design** | The brief places the headline reveal at 3–4 s. Could not be measured reliably here (browser pane was backgrounded, so no paint entries) |
| JS (homepage, total) | 548 KB compressed / 1.9 MB decoded | 3D chunk (three + R3F + drei) ≈ 989 KB decoded, loaded lazily after hydration |

## Not tested (and why)

- **Payments end to end** — no Razorpay test keys or service-role key in this environment (blocked).
- **Email confirmation / password reset delivery** — needs custom SMTP in Supabase Auth.
- **Mobile OTP** — needs an SMS provider; flag is off.
- **Secure video playback** — needs Bunny Stream credentials and lesson video IDs.
- **Real enquiry submission through the UI** — avoided creating live CRM leads; validation, honeypot,
  origin and rate-limit paths were tested, and the DB function was exercised indirectly by the seat request.
- **Reduced-motion rendering in a browser** — implemented and code-reviewed; not toggled in a browser here.
- **Lighthouse / real devices / Safari / Firefox / screen-reader walkthrough / load testing** — not run.
- **Intro animation timing** — verified in code and by final frames; live motion review needs a visible browser.
