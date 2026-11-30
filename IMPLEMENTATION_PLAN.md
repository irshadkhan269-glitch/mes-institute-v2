# MES Institute — Implementation Plan & Status

Phase 1 MVP status as of **2026-11-20**. Statuses:
**Tested** (implemented and verified) · **Implemented** (built, type-checked, not exercised end to end) ·
**Partially implemented** · **Blocked** (needs credentials/config from MES Institute) · **Planned** (later phase).

> **Production readiness: not yet.** Deployment is not done. Payments use **Razorpay Magic Checkout (1-click)**,
> implemented but switched off until keys are added and Razorpay activates Magic Checkout on the account;
> until then the enrol page routes students to admissions.

## 7-day plan (MVP)

| Day | Scope | Status |
|---|---|---|
| 1 | Architecture, design tokens, navigation, layouts, database foundation | Done |
| 2 | Cinematic Three.js homepage, camera, candlesticks, brand reveal, fallback | Done |
| 3 | Stacked scroll section, About, catalogue, course detail, Contact | Done |
| 4 | Auth, student dashboard, enrolment, access control, recorded lessons | Done |
| 5 | Admin, payments (test mode), verification, live classes, assessments | Done — Razorpay Magic Checkout built; awaiting keys/activation |
| 6 | Testing desktop/mobile, auth, permissions, enrolments, animation | Done (see TESTING.md) |
| 7 | Production build, deployment, verification, launch checklist | Build done; **deployment not done** (by request: local build only) |

## Feature status

### Public website
| Feature | Status |
|---|---|
| Cinematic 3D hero (instanced candles, reflective floor, emerald grid, bloom, horizon light, MA/support lines, particles, concept panels, next-batch badge from the DB) | Tested (visual, desktop + phone, production build) |
| Scroll-driven hero (headline visible on load; scroll lights the chart past→present, traces lines, dollies the camera; reversible) | Tested (0 / 50 / 98% of the pin, desktop + phone) |
| Pointer parallax, scroll-driven camera, adaptive DPR, off-screen pause | Implemented |
| No-WebGL SVG fallback, low-power tier | Implemented |
| Reduced-motion branch (static final frame, accordion deck) | Implemented (code-reviewed) |
| Stacked learning deck (pinned, scrubbed, snap, reverse, title strips, perspective) on all screen sizes, compact cards on small/short screens | Tested (1440×900, 800×600, 375×812) |
| Reduced-motion / very short screen accordion | Implemented (tested earlier on mobile before the deck became scroll-driven there) |
| Navigation with dropdowns, mobile menu | Tested |
| About, Courses (live DB), Course detail (all required fields), Student Academy, Trading Lab, Live Classes, Resources + 4 articles, Stories (no testimonials), Help (FAQ search), Contact, Legal (draft), Verify certificate | Tested (render + status codes) |
| Trading Practice Lab (interactive simulated chart, SMA/EMA/RSI/volume, S/R, 6 patterns, 5 exercises) | Tested (render + indicator unit tests) |
| Practice Simulator (`/trading-lab/simulator`): 5 seeded scenarios, replay with play/speed, virtual long/short orders filling at the next open, stop-loss/target (gaps, stop-first ties), risk-based sizing, equity curve, stats, journal + CSV, progress saved in the browser | Tested (14 engine unit tests; full trade cycle in the browser, desktop + phone) |
| Chart Pattern Library: 8 animated lessons, chapters, synced captions + transcript, keyboard/fullscreen, library + detail pages, homepage section, nav/sitemap | Tested (desktop 1440×900 + phone 375×812, unit tests) |
| AI voice-over for pattern lessons (Kokoro `af_heart`, 41 clips); ElevenLabs / Sarvam AI adapters ready | Tested (generation + browser playback). Not yet reviewed by a human listener |
| Lesson background music (original, generated in code), ducking under the voice, on/off toggle | Tested (Web Audio levels, pause/toggle/language behaviour, desktop + phone). Not yet reviewed by ear |
| Enquiry API (origin check, rate limit, zod, honeypot, consent) → built-in CRM | Tested end to end (form → API 200 → lead + activity in the CRM; test lead deleted) |
| CRM webhook forwarding | Implemented — Blocked (no `CRM_WEBHOOK_URL`) |
| SEO: metadata, OG image, sitemap, robots | Implemented |
| Analytics (GA4, Meta Pixel) behind consent | Implemented — Blocked (no IDs) |

### Accounts & academy
| Feature | Status |
|---|---|
| Email registration / login / sign-out | Tested (login, sign-out); registration UI implemented |
| Email confirmation & password reset delivery | Blocked (custom SMTP in Supabase) |
| Mobile OTP | Implemented behind flag — Blocked (SMS provider) |
| Account creation separate from course access | Tested |
| Dashboard, My Courses, progress | Tested |
| Lesson player: module nav, completion, prev/next | Tested |
| Playback resume (position saved) | Implemented (needs a video provider to exercise) |
| Secure video (Bunny signed embeds) | Implemented — Blocked (Bunny credentials) |
| Authorized resource downloads (signed URLs) | Implemented |
| Live classes: batches, IST calendar, join window, attendance, ICS | Tested (calendar, ICS); join window unit-tested |
| Assessments: MCQ, pass mark, attempts, results, review rules | Tested |
| Certificates: criteria, issuance, printable view, public verification | Tested |
| Orders page | Implemented |
| Profile / settings (password change) | Implemented |

### Enrolment & payments
| Feature | Status |
|---|---|
| Batch seat request → admin confirmation | Tested |
| Free course enrolment (`enrol_free_course`) | Implemented (no free course exists yet) |
| Eligibility application + staff approval auto-grants access | Implemented |
| One-time payment via Razorpay **Magic Checkout (1-click)** (order with line items → verify → idempotent fulfilment → access); Standard Checkout fallback via `payments.magic_checkout` | Implemented — **Blocked**: Razorpay keys, service-role key, Magic Checkout activation by Razorpay, a priced course, then `module.payments` |
| Magic Checkout shipping-info API (free "Digital access", no COD) | Tested (HTTP calls + unit tests) |
| Payment webhook with signature + event idempotency | Implemented — Blocked (webhook secret) |
| Refunds | Partially implemented (recorded in Admin; issued in Razorpay dashboard) |
| Promo codes (admin Promotions page, enrol-page code box, server re-quote in the order API, redemption on fulfilment, discount shown in Admin → Payments) | Implemented — database rules tested (rolled-back SQL tests); UI not clicked through (needs staff/student sessions); takes payment once Razorpay is enabled |
| Time-limited offers (offer label, struck-through price, validity window on a price) | Implemented (pricing fields + display) |
| Subscriptions | Partially implemented (data model only) — Planned for UI |

### Admin
| Feature | Status |
|---|---|
| RBAC (Super Admin, Admin, Instructor, Support + existing CRM roles), server checks + RLS | Tested (Super Admin; student denial) |
| Overview KPIs | Tested |
| Students, Courses (pricing, eligibility, modules), Lessons (+materials upload), Batches, Live classes + attendance, Assessments, Enrolments + eligibility review, Payments, Certificates, Enquiries (CRM), Staff, Settings (permission matrix, module flags, integration status), Audit log | Implemented; Enrolments, Assessments, Overview, Settings, Courses, Students tested in browser |
| Staff invites | Implemented — Blocked (service-role key) |
| Reordering modules/lessons by permission (Instructors: lessons via `lessons.manage`; modules need `courses.manage`) | Tested (simulated Instructor in a rolled-back DB test) |

### Platform
| Feature | Status |
|---|---|
| Additive DB migrations, RLS on all tables, audit triggers, feature flags | Tested |
| Security headers / CSP | Implemented |
| Rate limiting shared across instances (Postgres, service-role only; hashed keys) with in-memory fallback | Implemented — DB function tested; active once `SUPABASE_SERVICE_ROLE_KEY` is set |
| Provider adapters with `not_configured` results | Implemented |

### Planned (later phases)
Multi-asset virtual portfolios, strategy backtesting, licensed market-data API,
learning analytics, gamification, subscription checkout, Google Calendar sync,
consolidating legacy + permission RLS policies, real student stories (with consent).

## Acceptance criteria

| Criterion | Status |
|---|---|
| Cinematic 3D homepage works | Met |
| Stacked scroll animation works | Met |
| Responsive public pages work | Met |
| Course catalogue displays real database records | Met |
| Student registration and login work | Login met; registration needs SMTP for confirmation emails |
| Course access permissions work | Met |
| Students can access authorized learning materials | Met (lessons); file downloads implemented |
| Basic student dashboard works | Met |
| Admin can manage courses and students | Met |
| Payment verification works for paid enrolments | **Not met yet** — Magic Checkout code ready; needs keys + activation to test end to end |
| Enquiry forms store submissions | Met (submitted through the form; the test lead was deleted afterwards) |
| Security checks pass | Met (advisor notices documented) |
| Mobile fallback works | Met |
| Production build succeeds | Met |
| Deployment is verified | **Not met — not deployed** |

## Launch checklist

1. Payments: add `SUPABASE_SERVICE_ROLE_KEY` + Razorpay test keys, get Magic Checkout activated, set the shipping-info URL in the Razorpay Dashboard (INTEGRATIONS.md), add a priced course, enable `module.payments`, run a test purchase.
2. Configure custom SMTP and (optionally) an SMS provider in Supabase Auth; enable leaked-password protection.
3. Replace DEMO lessons, batches and materials with real content; add instructor details, pricing and eligibility.
4. Create real staff accounts (invite from Admin → Staff) and set the permission matrix.
5. Legal review of `/legal` drafts; set `NEXT_PUBLIC_CONTACT_EMAIL` if a public email should show.
6. Add analytics IDs (optional), deploy to Vercel, set redirect URLs, run DEPLOYMENT.md §6 checks.
