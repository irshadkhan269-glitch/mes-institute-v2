# Changelog

## Unreleased

### Changed
- **Trading Lab overview page** (10 Dec 2026): `/trading-lab` is now an information page. It explains what the Lab
  is and why practising through games matters, then shows a card for each tool (the quiz game, the Trading Practice
  Lab, the Practice Simulator and TradeQuest) and a suggested order to use them in.
  - The interactive chart, indicators and exercises moved from `/trading-lab` to `/trading-lab/practice-lab`. The
    three link cards under the chart are gone (the overview page has them); a link back to the overview replaces them.
  - Menu and footer: "Trading Lab" opens the overview and "Trading Practice Lab" opens the chart. The sitemap, the
    homepage "Explore Practice Lab" link and the FAQ link point to the new chart address.
- **Homepage hero button** (10 Dec 2026): the large "Play TradeQuest" button is now "Explore Trading Lab" and opens
  `/trading-lab`, where TradeQuest, the simulator and the quiz game are all listed. "Open Demat" stays the
  highlighted button. The TradeQuest section further down the homepage still links to TradeQuest.

### Added
- **Who Wants to Be a Trader in the Trading Lab** (10 Dec 2026): a stock market quiz game with 157 questions in four
  sections (Classic rounds with four difficulty levels, Term drill, Case studies, Chart reading), played with virtual
  money, with an explanation, an example and a jargon buster after every answer.
  - New information page `/trading-lab/who-wants-to-be-a-trader`, a card on the Trading Lab page, and links in the
    Trading Lab menu, the footer and the sitemap.
  - The game is one self-contained static page, `public/who-wants-to-be-a-trader.html` (plain HTML, CSS and
    JavaScript, no build step, no account, no database). Best scores and settings are kept in the visitor's browser.
    It uses the MES palette (red accent in light, green in dark) and has a link back to the Trading Lab.
  - Its fonts (Space Grotesk, Inter, JetBrains Mono; SIL Open Font License) are served from `public/fonts/quiz/`,
    because the site's Content-Security-Policy allows fonts from this site only.
  - Education only: virtual money, made-up example charts, no recommendations.
- **IPO Alerts tab** (1 Dec 2026): a new `/ipo` page in the main navigation and footer.
  - It lists open, upcoming, recently closed and recently listed IPOs from the Upstox IPO API, with mainboard and SME
    filters. Each IPO has a details page: price band, lot size, minimum amount, bidding window, subscription, timeline,
    offer documents and registrar.
  - Email alerts for signed-in accounts: a daily "opens today" email (SME optional) and per-IPO reminders on the
    opening and last bidding days. A daily job sends them (Vercel Cron, about 08:00 IST) and never sends the same
    alert twice.
  - New admin module **IPO Alerts** (permission `ipo.manage`): connection status, sign-up counts, hiding an IPO, run
    history and sending alerts by hand. Feature flag: `ipo.email_alerts`.
  - It needs `UPSTOX_ANALYTICS_TOKEN` (read-only); the emails also need `SUPABASE_SERVICE_ROLE_KEY` and
    `CRON_SECRET`. Information only: no recommendations and no IPO applications. See INTEGRATIONS.md.
- **Live on mesinstitute.com** (30 Nov 2026): first production deployment from the `production` branch, and the
  domain's DNS moved from Netlify/Bolt to Vercel (email and other subdomains unchanged).
  Pages are indexable only on mesinstitute.com (`isPrimarySite()`); the vercel.app address asks search engines not
  to index it. Vercel functions run in Mumbai (`bom1`), next to the database.
- **New homepage hero and tagline: "Build Skills. Develop Discipline. Master Trading."** The tagline is the hero
  headline (last line in brand green) and the link-preview title and image, replacing "Understand the Market. Master the
  Logic."; "Know your exit before you enter." leads the intro text. Replaces the 3D chart scene. Next to the headline, an
  example trade plan (₹1,00,000 capital, entry ₹412.50, stop ₹408.30) with a risk-per-trade slider (0.5–2%) that
  shows the position size and the result at the stop (−1R) and at the target (2R). Behind it, a simulated chart draws
  the plan's zones and plays three runs: target reached, stopped out as planned, target reached. Labelled as an
  example and an illustration with simulated prices. Plain SVG and HTML (no WebGL), follows light/dark mode, pauses
  off-screen, honours reduced motion; headline first on phones. The old 3D hero files stay in the codebase, unused.
- **New colours: MES palette with light and dark mode.** The site follows the device setting, with a sun/moon
  switch in the header and mobile menu (remembered, no flash on load). Logo green `#39E27A` for buttons, profit/loss
  greens and reds for candles, blue/orange for buy/sell in the simulator, palette soft shades for badges, a new logo
  mark (green candles on the `#08110D` box). The hero and the chart-lesson player follow the theme too; only the
  closing banner stays dark. Every public page passes an automatic contrast check in both modes (except the palette grey on the light
  page, 4.3:1). See DESIGN_SYSTEM.md.
- **Google AI Studio voice-over option** for the Chart Pattern Library: `gemini` provider in
  `npm run narration:generate` (Gemini 3.8 TTS; prebuilt, library or AI Studio-designed voices; teaching-style
  delivery instructions) and `npm run narration:voices -- --provider gemini`. Needs `GEMINI_API_KEY`; the current
  Kokoro clips stay until it is run. Admin → Settings now shows which voice the clips use.
- **Hinglish narration** for the Chart Pattern Library: Hinglish lines for all 41 chapters (draft for review), a
  `--lang hinglish` track in the narration script, and an English / Hinglish switch in the lesson player (start screen
  and control bar; remembered per browser; captions and transcript tagged `hi-Latn`). Bull Flag is voiced in both
  languages with Google AI Studio's Ludo voice; the other lessons keep the Kokoro English voice for now.
- Narration script: waits out per-minute rate limits and stops cleanly on daily ones; a lesson changes voice only once
  every chapter of the new voice is ready (staged in `.tools/narration-staging/`, resumable); `narration:import`
  brings in clips made in AI Studio's web app. English Ludo voice now also on Head and Shoulders, Inverse Head and
  Shoulders, Double Top and Double Bottom.

## 0.3.0 — 2026-11-21

### Added
- **Practice Simulator** (`/trading-lab/simulator`): five seeded practice scenarios replayed one session at a
  time; virtual long/short orders that fill at the next open, stop-loss and target (gap-aware, stop first on ties),
  risk-based position sizing, virtual account, stats, equity curve and a trade journal with CSV download.
  Linked from the Trading Lab and the navigation.
- **Promo codes**: admin Promotions page (`promotions.manage`), "Have a promo code?" on the enrol page, server-side
  re-quote in the order API, discount on Magic Checkout line items, redemption recorded on payment, discount shown
  in Admin → Payments. Migration `20261121090139_web_promo_codes`.
- **Shared rate limiting** in Postgres (service role only, hashed keys) with an in-memory fallback.
  Migration `20261121085313_web_shared_rate_limit`.

### Changed
- Instructors can reorder lessons (and anyone with `courses.manage` can reorder modules).
  Migration `20261121085310_web_reorder_permissions`.
- Offer labels on the enrol page show their end date; "promo codes coming soon" removed.

### Fixed
- Duplicate SVG gradient id when the logo appears in both header and footer.
- Password-reset and sign-up confirmation links only worked in the browser that requested them; they now work in
  any browser on the device (new `/auth/confirm` page), with clear messages for expired or mismatched links.
- The dev server logged Server Function arguments, including passwords; that logging is now off.

## 0.2.0 — 2026-11-21

### Added
- **Chart Pattern Library** (`/chart-patterns`, `/chart-patterns/[slug]`): eight animated, chaptered lessons drawn
  candle by candle on simulated data, with synced captions, a transcript, keyboard shortcuts, fullscreen, and a
  checklist (identify, confirm, target, invalidation, mistakes) per pattern. Homepage section, Trading Lab link,
  "Trading Lab" nav dropdown, footer and sitemap entries.
- **AI voice-over** for every chapter, generated locally with the open-source **Kokoro-82M** model
  (`scripts/kokoro_tts.py`, Apache-2.0, no account; voice `af_heart`): 41 clips the player plays in sync with the
  chart and captions. Pipeline: `scripts/narration.mts` (`npm run narration:*`) with Kokoro, ElevenLabs and
  Sarvam AI adapters, a manifest, and admin integration status (`x of 41 clips`).
- **Background music** for every lesson: an original 62.6 s loop composed in code (`scripts/music_bed.py`,
  `npm run music:generate`), played on Web Audio, ducked under the narrator, with a music toggle (key B).
- Unit tests for pattern content, candle generation, the lesson timeline and the audio assets.

## 0.1.1 — 2026-11-20

### Added
- Razorpay **Magic Checkout (1-click)**: orders carry course line items, checkout opens with
  `one_click_checkout`, and `/api/payments/magic/shipping-info` answers with free digital delivery (no COD).
  Flag `payments.magic_checkout` (migration 11) switches back to Standard Checkout.

### Changed
- **Hero redesign.** The first screen now shows the headline, a next-batch badge (from the database) and a
  finished 3D composition: reflective floor, glowing emerald grid, horizon light, bloom, and a part-lit chart.
  Scrolling (hero pinned) lights the chart candle by candle, traces the moving average and support level, and
  glides the camera in. "Logic." gets an emerald gradient accent. The "Scroll to enter the market" cue and
  the Skip button are gone. Added `@react-three/postprocessing` 3.2.2 (bloom, vignette, tone mapping).
- The stacked learning deck is scroll-driven on every screen size (was desktop-only; smaller screens
  used tap-to-open). Compact card layout on small/short screens; card visuals use container queries.

### Removed
- Google One Tap sign-in (added by mistake for "One Tap"; removed at the owner's request, migration 10).

### Changed
- Payments stay switched off (`module.payments`) until keys are added and Razorpay activates Magic Checkout.

## 0.1.0 — 2026-11-20 · Phase 1 MVP (not deployed)

### Added
- Next.js 16 + React 19 + TypeScript + Tailwind v4 application with the MES Institute design system.
- Cinematic React Three Fiber homepage hero with a 4-second skippable intro, scroll and pointer camera,
  performance tiers and a no-WebGL fallback.
- Stacked learning deck (GSAP ScrollTrigger) with five typed cards and interactive visuals; accessible
  accordion on mobile and with reduced motion.
- Public pages: About, Courses & Bootcamps, course detail, Student Academy, Trading Practice Lab, Live
  Classes & Events, Resources & Blog (4 articles), Student Stories, FAQs & Help, Contact & Enquiry,
  Legal & Policies (draft), certificate verification; sitemap, robots, OG image.
- Auth (email/password, flag-gated mobile OTP, password reset) and the protected Student Academy:
  dashboard, courses, lesson player, live classes + ICS, assessments, certificates, orders, profile, settings.
- Enrolment hub (free, eligibility, one-time payment, batch seat request) and Razorpay order/verify/webhook
  routes with idempotent fulfilment.
- Admin panel with 13 modules, permission matrix, feature flags, integration status and audit log.
- Provider adapters: Razorpay, Bunny Stream, live-class links, CRM webhook, Resend, MSG91, ICS, analytics,
  market data (simulated).
- Supabase migrations 1–8 (additive): RBAC, pricing, eligibility, assessments, certificates, orders/payments/
  refunds/events, notifications, audit logs, feature flags, RLS, RPCs, compatibility views, FK indexes.
- Vitest unit tests (34) and project documentation.

### Fixed during QA
- Admin edit forms reverting to stale values after save.
- Accessible names for the login password field, quiz options and admin sign-out.
- Mobile stacked cards hiding content; hero copy/chart collision on short laptops.
- Enquiry API now forwards to the optional CRM webhook.

### Known gaps
See IMPLEMENTATION_PLAN.md: payments and deployment blocked on credentials; SMTP/SMS configuration required.
