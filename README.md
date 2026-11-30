# MES Institute

Premium stock market education platform for **mesinstitute.com** — a cinematic 3D public website, a
student academy and an administration system on Next.js 16 + Supabase.

> Phase 1 MVP. See [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) for the feature status table and what
> is blocked on credentials. **Live at https://mesinstitute.com** (production branch `production`).

**Preview:** https://mes-institute-git-main-ai-1509.vercel.app — the latest build of `main` on Vercel.
Public since 30 Nov 2026 (Vercel Authentication off; search engines are told not to index it). Every push to `main` updates it;
only the `production` branch deploys to production (see [DEPLOYMENT.md](DEPLOYMENT.md#5-deploy)).

## What's inside

- **Trade-plan homepage hero** — "Build Skills. Develop Discipline. Master Trading." beside an example trade plan: a risk-per-trade slider sizes the position, and a simulated chart draws the plan and plays target-reached and stopped-out runs. SVG and HTML only, follows light/dark mode, honours reduced motion. (The earlier 3D hero is still in the codebase, unused.)
- **Stacked learning deck** — five pinned, scroll-scrubbed cards (GSAP ScrollTrigger) that expand,
  compress into title strips and reverse cleanly — on desktop, tablet and phone; an accessible accordion with reduced motion.
- **Chart Pattern Library** (`/chart-patterns`) — eight animated pattern lessons (Head and Shoulders, inverse,
  Double Top/Bottom, ascending/descending triangles, Bull Flag, Cup and Handle). Each chart is drawn candle by
  candle on simulated data in sync with the narration, with chapters, synced captions and a transcript in
  an AI voice-over generated locally with the open-source Kokoro-82M model, synced captions and a transcript. An
  original background-music bed (composed in code) plays under every lesson and ducks while the narrator speaks;
  viewers can switch it off.
- **Public site** — About, Courses & Bootcamps (live catalogue), course detail, Student Academy,
  Trading Practice Lab (interactive simulated chart, indicators, patterns, exercises) with a **Practice Simulator**
  (`/trading-lab/simulator`: replayed simulated sessions, virtual orders with stop-loss/target, risk-based sizing,
  trade journal), Live Classes,
  Resources & Blog, Student Stories, FAQs & Help, Contact & Enquiry, Legal & Policies, certificate verification.
- **Student Academy** (`/academy`) — dashboard, courses, lesson player with resume and completion,
  materials, live classes calendar with join windows and ICS export, assessments, certificates, orders, profile;
  promo codes at checkout (discount computed by the database).
- **Admin** (`/admin`) — overview, students, courses (pricing + eligibility), lessons, batches, live classes &
  attendance, assessments, enrolments & eligibility review, payments, **promotions (promo codes)**, certificates, enquiries (CRM), staff,
  settings (permission matrix, feature flags, integration status), audit log.
- **Database** — additive migrations on the existing Supabase schema with RLS everywhere, RBAC, idempotent
  payments and audit logging ([DATABASE.md](DATABASE.md)).

## Quick start

Requirements: Node.js 22 LTS.

```bash
cp .env.example .env.local   # fill NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
npm install
npm run dev                  # http://localhost:3000
```

Scripts:

| Command | What it does |
|---|---|
| `npm run dev` | Dev server (Turbopack) |
| `npm run typecheck` | `next typegen` + `tsc --noEmit` |
| `npm test` | Vitest unit tests |
| `npm run lint` | ESLint |
| `npm run build` / `npm start` | Production build / serve |
| `npm run narration:dry-run` | Show every voice-over line and character count (sends nothing) |
| `npm run narration:generate` | Generate the AI voice-over clips (Kokoro by default; `--provider elevenlabs` / `sarvam` need a key) |
| `npm run narration:voices` | List the voices on your ElevenLabs account (to choose `ELEVENLABS_VOICE`) |
| `npm run music:generate` | Re-render the original lesson background music (`scripts/music_bed.py`) |
| `npm run narration:index` | Rebuild the voice-over manifest from clips already in `public/media/patterns` |

This workspace used a project-local Node (`.tools/node`, git-ignored) because Node was not installed system-wide:
`export PATH="$PWD/.tools/node/bin:$PATH"`.

## Accounts and roles

- Anyone can register at `/register` (creates a student profile; no course access until enrolment).
- Staff accounts are created by invitation from Admin → Staff (needs `SUPABASE_SERVICE_ROLE_KEY`) or by
  setting `app_metadata.account_type = "staff"` on a user in Supabase. Roles: Super Admin, Admin,
  Instructor, Support (+ the existing CRM roles). Super Admin edits the permission matrix in Admin → Settings.

## Documentation

| File | Contents |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | Stack, rendering model, request flow, directory map |
| [DATABASE.md](DATABASE.md) | Schema mapping, RLS model, RPCs, payment idempotency |
| [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) | Tokens, type scale, motion, 3D performance tiers, accessibility |
| [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) | 7-day plan and feature status (Implemented/Tested/Partial/Blocked/Planned) |
| [INTEGRATIONS.md](INTEGRATIONS.md) | Provider adapters and activation steps |
| [SECURITY.md](SECURITY.md) | Auth, authorization layers, payments, hardening, compliance |
| [TESTING.md](TESTING.md) | What was tested, how, and results |
| [DEPLOYMENT.md](DEPLOYMENT.md) | Vercel + Supabase setup, go-live and rollback |
| [CHANGELOG.md](CHANGELOG.md) | Release notes |

## Compliance

Education only — no tips, advisory, portfolio management or trade execution. The Trading Lab is simulated.
No SEBI registration is claimed; MES Institute certificates are not SEBI/NISM certifications. No invented
prices, instructors, outcomes or testimonials. No WhatsApp and no AI support features, by requirement.
