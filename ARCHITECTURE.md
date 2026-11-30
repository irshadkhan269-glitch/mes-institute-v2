# MES Institute — Architecture

## Stack

| Layer | Choice | Version |
|---|---|---|
| Framework | Next.js App Router, React Server Components, Turbopack | 16.4.6 / React 19.3 |
| Language | TypeScript (strict) | 5.x |
| Styling | Tailwind CSS v4 + shadcn/ui pattern (CVA, Radix `Slot`) | 4.3 |
| 3D | three, @react-three/fiber, @react-three/drei, @react-three/postprocessing | 0.187 / 9.8 / 10.7 / 3.2 |
| Motion | GSAP + ScrollTrigger + @gsap/react | 3.15 |
| Data/Auth | Supabase Postgres 17 + Supabase Auth via @supabase/ssr | ssr 0.12 |
| Validation/forms | Zod 4, React Hook Form 7 | |
| Tests | Vitest 5 | |
| Hosting | Vercel + Supabase | |

## Rendering model

`cacheComponents` (Next 16's Cache Components) is **disabled** on purpose: the academy and admin read the
session on nearly every route, and the classic model (dynamic for authenticated routes, ISR for public ones)
is simpler to reason about and audit. Public catalogue pages export `revalidate = 300` and read through a
cookie-less anonymous Supabase client, so they are statically rendered and refreshed every five minutes.

## Request flow

```
Browser ──► src/proxy.ts (Next 16 "proxy", formerly middleware)
              • refreshes the Supabase session cookie
              • optimistic redirect: /academy/*, /admin/* → /login when signed out
          ──► Route (Server Component / Server Action / Route Handler)
              • src/lib/auth.ts  getAccess() → supabase.auth.getUser() + rpc('my_access')
              • requireStudent() / requireStaff(permission)   ← real authorization check
          ──► Supabase (RLS as the signed-in user)              ← final authority
              • service-role client only in payment routes (src/lib/supabase/admin.ts)
```

## Directory map

```
src/
  app/
    (site)/            public pages + homepage (SiteHeader/SiteFooter layout)
    (auth)/            login, register, forgot/reset password
    auth/              callback + signout route handlers
    academy/           protected student area (+ enrol/[slug])
    admin/             protected staff area
    api/               enquiry, payments (order/verify/webhook), materials, calendar
  components/
    home/hero/         FinancialWorld (R3F scene), HeroSection (DOM + timeline), fallback, data
    home/stacked/      StackedExperienceSection, StackedExperienceCard, useStackedScrollAnimation, visuals/
    site/              header, footer, logo, page hero, reveal, analytics/consent
    ui/                shadcn-style primitives
    public/patterns/   Chart Pattern Library: build-bars (anchors → simulated candles), timeline, PatternChart (SVG),
                       PatternLessonPlayer (client), PatternCard
    public/lab/sim/    Practice Simulator: scenarios (seeded regimes → OHLCV), engine (pure reducer: fills, stops,
                       targets, sizing, stats, CSV), SimChart, TradingSimulator (client-only, progress in localStorage)
    public/ academy/ admin/ auth/   feature components
  content/             articles, FAQs, legal drafts, chart-patterns (lesson data + narration scripts),
                       pattern-narration.json (AI voice-over manifest, written by scripts/narration.mts)
  lib/
    supabase/          server (cookie + public), browser, admin (service role)
    data/catalogue.ts  public catalogue reads
    integrations/      provider adapters (payments, video, live, crm, email, sms, calendar, market data)
    promo.ts           promo-code helpers (quote parsing, messages, status); discounts are computed in the database
    auth.ts env.ts env.server.ts rate-limit.ts utils.ts nav.ts gsap/
                       rate-limit.ts: Postgres-backed shared limiter (service role), in-memory fallback
supabase/migrations/   additive SQL migrations applied to the live project
scripts/narration.mts  build-time AI voice-over generator (Kokoro / ElevenLabs / Sarvam AI adapters), run with Node's type stripping
scripts/kokoro_tts.py  Kokoro-82M worker (model loaded once per run), run from .tools/kokoro-venv
scripts/music_bed.py   original lesson background music, synthesised with numpy (24 bars, seamless loop)
public/media/patterns/ generated voice-over clips (<slug>/<step>.m4a, AAC 64 kbps, 2.5 MB in total)
public/media/music/    lesson-bed.m4a (62.6 s loop, AAC 128 kbps, 1 MB)
```

## Homepage

1. **Hero** — `HeroSection` (client) server-renders the copy and lazy-loads `FinancialWorld` (`next/dynamic`,
   `ssr: false`). A shared mutable `HeroState { fill, dolly, scroll, px, py, reduced }` is written by GSAP
   (pinned, scroll-scrubbed light-up + camera dolly, then the post-release scroll-out) and pointer events, and read every frame by the scene —
   no React re-renders during animation. Instanced meshes keep the draw calls to a handful.
2. **Stacked deck** — `useStackedScrollAnimation` builds one scrubbed timeline inside `gsap.matchMedia`
   (any width, motion allowed, viewport ≥ 520px tall), pins the stage, sizes strips/cards from the viewport, and cleans up via `mm.revert()`. Content lives in
   `stacked-data.ts` (typed config); the bootcamp visual receives the real module list from the server.
3. Approach, flagship spotlight (live catalogue + next open batch), trust commitments, closing CTA.

## Chart Pattern Library

Lessons are data, not video files. `content/chart-patterns.ts` holds each pattern's anchor points, annotations
and chapters (each with the narration `text` used for the voice-over, captions and transcript).
`build-bars.ts` turns anchors into deterministic simulated candles (monotone cubic path + seeded noise; turning
points land exactly on their anchors). `timeline.ts` maps time → chapter → frame (candles grow in, then that
chapter's annotations draw). `PatternChart` is a pure SVG renderer shared by the client player and the
server-rendered thumbnails. The player's clock follows the narration clip while one plays, otherwise a
reading-pace estimate, so captions, chart and voice stay locked. Because the picture is code-drawn, it is
always accurate and a few KB instead of megabytes of video.
Audio: one narration track per lesson (`content/pattern-narration.json`, one clip per chapter). Background music
runs on Web Audio (`lesson-music.ts`, so iOS honours the fades) from one shared loop; the player ducks it under the
voice every frame using the levels in `content/lesson-music.ts`.

## Modularity for later phases

- Feature flags (`feature_flags`) gate modules (payments, OTP, Trading Lab extras) without deploys.
- Provider adapters expose `isConfigured()` and return `not_configured` instead of faking success.
- RBAC is data-driven (`roles`, `permissions`, `role_permissions`, `user_roles`) so new admin modules
  only need a permission key + a sidebar entry.
- Trading Lab chart math is isolated (`components/public/lab/indicators.ts`) and the market-data adapter
  has a `simulated` provider, ready for a licensed data API, virtual portfolios and backtesting later.

## Explicit exclusions

No WhatsApp integration or widgets and no AI chatbots/assistants anywhere in code, env, dependencies or
roadmap. (AI-generated *narration* for the pattern lessons is content production, added at the owner's request
on 2026-11-21 — not a support or assistant feature.) Support runs through the enquiry form, email, SMS notifications, instructors and the help center.
