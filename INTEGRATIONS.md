# MES Institute — Integrations

Every external service sits behind a provider adapter in `src/lib/integrations/`. Each adapter exposes
`isConfigured()` and returns `{ ok: false, reason: "not_configured" }` when its credentials are missing.
**Nothing simulates success.** Admin → Settings shows which integrations are configured (presence only,
never values), via `integrationStatus()` in `src/lib/integrations/index.ts`.

Status on 2026-11-20: no third-party credentials are configured in this environment, so every external
integration below is **implemented but not activated**.

| Integration | Adapter | Env vars | Used by | Status |
|---|---|---|---|---|
| Payment gateway — Razorpay **Magic Checkout (1-click)** | `payments/razorpay.ts`, `payments/magic-checkout.ts`, `payments/razorpay-signature.ts`, `/api/payments/magic/shipping-info` | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `SUPABASE_SERVICE_ROLE_KEY` (the checkout key ID is returned by the order API) | `/api/payments/order`, `/verify`, `/webhook`, `/academy/enrol/[slug]` | Implemented with Magic Checkout (flag `payments.magic_checkout`, on; turn off for Standard Checkout). Not activated: needs keys, Magic Checkout enabled on the Razorpay account, and `module.payments`. Line items, digital-delivery shipping answer and signatures unit-tested. Promo codes are applied before checkout (Razorpay's own coupon UI stays hidden). Refunds are recorded in Admin and issued from the Razorpay dashboard (no refund API call in Phase 1) |
| Email & password auth | Supabase Auth | — (dashboard SMTP) | `/register`, `/login`, `/forgot-password`, `/reset-password` | Implemented; production email needs custom SMTP in Supabase |
| Mobile OTP auth | Supabase Auth (phone) | — (dashboard SMS provider) | `/login` OTP tab | Implemented behind `auth.mobile_otp` flag (off) |
| Secure video — Bunny Stream | `video/bunny.ts`, `video/bunny-token.ts` | `BUNNY_STREAM_LIBRARY_ID`, `BUNNY_STREAM_TOKEN_KEY` | Lesson player (signed, expiring embed URLs) | Implemented; token generation unit-tested; not configured |
| Live classroom provider | `live/provider.ts` | `LIVE_CLASS_PROVIDER` (`zoom` · `google_meet` · `custom`) | Session join links (https only, shown in a time window) | Implemented; join URLs entered per session in Admin |
| CRM & lead management | Built-in CRM (`leads`, `lead_activities`) + `crm/webhook.ts` | `CRM_WEBHOOK_URL`, `CRM_WEBHOOK_SECRET` | `/api/enquiry`, Admin → Enquiries | Built-in CRM live; external forwarding optional (HMAC-signed) |
| Google Analytics 4 | `components/site/Analytics.tsx`, `analytics.ts` | `NEXT_PUBLIC_GA_MEASUREMENT_ID` | All pages, after consent | Implemented; not configured |
| Meta Pixel | same | `NEXT_PUBLIC_META_PIXEL_ID` | All pages, after consent | Implemented; not configured |
| Email notifications — Resend | `email/resend.ts` | `RESEND_API_KEY`, `EMAIL_FROM` | Notification sends | Implemented; not configured |
| SMS notifications — MSG91 | `sms/msg91.ts` | `MSG91_AUTH_KEY`, `MSG91_SENDER_ID`, `MSG91_TEMPLATE_ID` | Notification sends | Implemented; not configured |
| Calendar scheduling | `calendar/ics.ts` | (`GOOGLE_CALENDAR_CREDENTIALS_JSON` optional) | `/api/calendar/[cohortId]` ICS download | ICS export works without credentials; unit-tested |
| AI voice-over (Chart Pattern Library) — **Kokoro-82M (local, in use)**, Google AI Studio (Gemini TTS), ElevenLabs or Sarvam AI | `scripts/narration.mts` + `scripts/kokoro_tts.py` (build-time; nothing runs in the website) | Kokoro: none (`KOKORO_VOICE`, `KOKORO_SPEED` optional). Gemini: `GEMINI_API_KEY` [`GEMINI_VOICE`, `GEMINI_TTS_MODEL`, `GEMINI_TTS_STYLE`]. ElevenLabs: `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE` [`ELEVENLABS_MODEL`]. Sarvam AI: `SARVAM_API_KEY` [`SARVAM_MODEL`, `SARVAM_SPEAKER`]. `NARRATION_PROVIDER` picks one | `/chart-patterns` lesson player | **Live** — 41 clips (one per chapter) generated with Kokoro (`af_heart`), 2.5 MB AAC. Switching to Google's Ludo voice (28 Nov 2026): English done for Bull Flag, Head and Shoulders, Inverse H&S, Double Top, Double Bottom (27 chapters; the other 3 lessons still Kokoro); Hinglish done for Bull Flag. Remaining clips are made in AI Studio's web app (free daily quota) and imported. ElevenLabs (voice `NOpBlnGInO9m6vDvFkFC`, `eleven_v4`) is configured in `.env.local` except the key |
| IPO data (Upstox) | `ipo/upstox.ts` | `UPSTOX_ANALYTICS_TOKEN` | IPO Alerts page (`/ipo`), alert emails | Read-only Analytics Token; the page shows “unavailable” until it is set |
| IPO alert emails | `src/lib/ipo/run-alerts.ts` | `UPSTOX_ANALYTICS_TOKEN`, `RESEND_API_KEY`, `EMAIL_FROM`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET` | Daily job (Vercel Cron) | Off until all are set; flag `ipo.email_alerts` |
| Market data API | `market-data.ts` | `MARKET_DATA_PROVIDER`, `MARKET_DATA_API_KEY` | Trading Lab | `simulated` provider active; external provider returns `not_configured` |

## Onetapay (chosen 24 Nov 2026, not built yet)

MES Institute wants course payments through **Onetapay** (onetapay.com, M/S Ulgamy Digital Private Limited),
with automatic course access after payment. Onetapay is a creator platform (payment pages, courses, paid
Telegram groups), not a developer payment gateway. Its "Custom API" is listed only on the Yearly plan
(₹1,499/month, 5% platform fee; Free is 10%, Monthly ₹999/month is 8%) and has no public documentation.

**Waiting on:** Yearly plan, plus API docs and test keys from Onetapay (help@onetapay.com). The integration
needs Onetapay to support:
- creating a payment for a given amount with our order reference and a return URL;
- signed webhooks for success, failure and refund;
- payment-status lookup;
- a refund API.

**What changes when it's built:**
- New: an adapter in `payments/onetapay.ts`, the enrol-page checkout, a `/api/payments/onetapay/webhook`
  route, and a migration allowing `orders.provider = 'onetapay'`.
- Unchanged: orders, promo codes, `fulfil_order`, refunds records and Admin → Payments.
- The Razorpay code stays switched off as a fallback.

## Razorpay Magic Checkout (1-click) setup

Magic Checkout lets returning shoppers pay with details saved across Razorpay merchants. For a course
(digital product) the site sends one line item per course and answers Razorpay's shipping question with a
free, always-serviceable **Digital access** method and no cash-on-delivery.

1. Razorpay Dashboard (test mode) → generate API keys → set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`;
   set `SUPABASE_SERVICE_ROLE_KEY`.
2. Ask Razorpay to **activate Magic Checkout** on the account (your Razorpay SPOC or their Magic Checkout
   request form). It's an on-demand feature.
3. Dashboard → Magic Checkout → Platform Setup → **Custom E-Commerce Platform**.
4. Shipping Setup → Shipping Service type **API** → URL for shipping info:
   `https://mesinstitute.com/api/payments/magic/shipping-info` (public, no auth — it returns only the static
   digital-delivery answer). Leave COD off.
5. Coupons: not used in Phase 1 (checkout opens with `show_coupons: false`). If the Dashboard insists on
   promotion URLs, ask Razorpay to disable coupons for the account.
6. **Ask Razorpay whether address collection can be skipped for digital goods** — their docs don't say.
   Until then shoppers may be asked for an address; delivery is still "Digital access", free.
7. Webhook (`order.paid`, `payment.captured`, `payment.failed`) → `RAZORPAY_WEBHOOK_SECRET`.
8. Add a `one_time` price to a course (Admin → Courses → Pricing) and turn on `module.payments`
   (Admin → Settings). Run a test purchase.

If Magic Checkout isn't activated yet, switch `payments.magic_checkout` off: the same flow then uses
Razorpay Standard Checkout with no other change.

## AI voice-over setup (Chart Pattern Library)

**Current: Kokoro-82M, generated locally.** Kokoro is an open-weight TTS model (Apache-2.0 — commercial use allowed),
run through `kokoro-onnx` (MIT). It is installed under the git-ignored `.tools/` folder and needs no account:

| Piece | Source | Size |
|---|---|---|
| Python 3.12.16 (standalone, checksum-verified) | github.com/astral-sh/python-build-standalone, release 20261110 | 25 MB download → `.tools/python312` |
| `kokoro-onnx==0.6.1` + onnxruntime, numpy, phonemizer, espeakng-loader | PyPI | → `.tools/kokoro-venv` (161 MB installed) |
| `kokoro-v1.0.int8.onnx` (92.4 MB), `voices-v1.0.bin` (28.2 MB) | github.com/thewh1teagle/kokoro-onnx, release model-files-v1.0 | `.tools/kokoro/` |

Regenerate with `npm run narration:generate -- --force` (about a minute for all 41 clips on Apple silicon); WAV is
encoded to AAC with macOS `afconvert`. Voice: `KOKORO_VOICE` (default `af_heart`, American English; British options
include `bf_emma` and `bf_isabella`). Synthetic speech is less natural than a commercial voice — have someone listen
before launch.

**Background music:** original, composed in code by `scripts/music_bed.py` (numpy synthesis — pads, plucks, bass,
soft drums, convolution reverb; seamless 24-bar loop) and encoded with `afconvert` (`npm run music:generate`).
No third-party music, so no licence or attribution is needed. Replace `public/media/music/lesson-bed.m4a` with a
licensed track if preferred and update `loopSeconds` in `src/content/lesson-music.ts`.

**Switching to a Google AI Studio voice (Gemini TTS):**

1. In [Google AI Studio](https://aistudio.google.com/generate-speech), listen to voices and pick one: one of the 30
   prebuilt voices (for example Charon, Kore, Sulafat), a voice from the Extended Voice Library (filter by
   language `en-IN` for Indian English), or a voice you design or remix there (its ID starts with `voice_`).
2. AI Studio → **Get API key**, in the same Google project as any voice you designed. Use a key with billing on:
   on the free tier Google may use the content to improve its products, and limits are low. Check Google's current
   pricing and terms for commercial use.
3. Add to `.env.local` (build-time only, never `NEXT_PUBLIC_`): `GEMINI_API_KEY=…` and `GEMINI_VOICE=<name or ID>`.
   Optional: `GEMINI_TTS_MODEL` (default `gemini-3.8-flash-tts`; `gemini-3.8-flash-lite-tts` is cheaper) and
   `GEMINI_TTS_STYLE` (delivery instructions sent as speech metadata, never read aloud; the default asks for a calm,
   clear teaching tone; an empty value turns it off).
4. `npm run narration:voices -- --provider gemini --language en-IN` lists library voices and your own voices.
5. Try one lesson first: `npm run narration:generate -- --provider gemini --pattern bull-flag`, listen on
   `/chart-patterns/bull-flag`, then run it without `--pattern` for all 41 clips. Each lesson switches voice as a
   whole, so a lesson never mixes voices. Set `NARRATION_PROVIDER=gemini` to make it the default.

**Hinglish narration (second track):** every lesson can also play in Hinglish. The lines are in
`src/content/chart-patterns-hinglish.ts` (Roman script, a draft for MES Institute review; an optional `speech` field
per chapter lets the voice read a different spelling, e.g. Hindi words in Devanagari, while captions keep `text`).
`npm run narration:generate -- --provider gemini --lang hinglish` writes `public/media/patterns/<slug>/hinglish/` and
`src/content/pattern-narration.hinglish.json`; delivery uses `GEMINI_TTS_STYLE_HINGLISH` (default: natural Hinglish,
calm teaching tone) and `GEMINI_VOICE_HINGLISH` (defaults to `GEMINI_VOICE`). The lesson player shows an
English / Hinglish switch when a lesson has Hinglish lines for every chapter (remembered per browser); Hinglish plays
with captions only until its clips exist.

**Limits and safe re-runs:** on AI Studio's free tier Gemini TTS allows only 10 requests a day and 3 a minute (seen
28 Nov 2026), and free-tier content may be used by Google to improve its products. With billing on, Gemini 3.8 Flash
TTS costs about $0.00225 per 10 s of audio (Google's price list, through 31 Dec 2026; doubles from 1 Jan 2027), so the
whole library (82 clips, ~12 minutes) is well under $1. Run one generate command at a time. The script waits out
per-minute limits, stops with a clear message on a daily limit, and keeps finished clips. When a lesson switches to a
new voice, the new clips are built in `.tools/narration-staging/` and replace the old voice only once every chapter
is ready, so an interrupted run never leaves a lesson half-voiced; the next run resumes from the staged clips.

**Without API billing (how the Ludo clips are being made):** generate each chapter in AI Studio's speech playground
(aistudio.google.com/generate-speech; one speech block, voice Ludo, style as above, chapter text verbatim), download
the WAV, and save it as `.tools/aistudio-clips/<lang>/<slug>/<step>.wav` (`.tools/aistudio-take.sh` files a batch
of downloads in order). Then `npm run narration:import -- --lang en --from .tools/aistudio-clips --voice Ludo` (or
`--lang hinglish`) converts them to AAC and switches each lesson whose chapters are all present. The free AI Studio
quota allowed about 22 clips on 28 Nov 2026 before showing "Quota limit reached"; it resets daily.

Adapter: `scripts/narration.mts` (provider `gemini`) with request/response/WAV helpers in
`src/lib/narration/gemini-tts.ts` (unit-tested). It calls `POST /v1beta/interactions`; the WAV (24 kHz mono) is
encoded to AAC with `afconvert`.

**Upgrading to ElevenLabs or Sarvam AI later:**

1. Pick a provider. **ElevenLabs** (`eleven_multilingual_v2` default; this project is set to `eleven_v4`) uses a voice
   ID from your ElevenLabs library; **Sarvam AI** (Bulbul, `bulbul:v3` default) offers Indian-English voices.
2. Add the key to `.env.local` — build-time only, never `NEXT_PUBLIC_`. For ElevenLabs, run `npm run narration:voices`
   to list your account's voices and set `ELEVENLABS_VOICE`. The key needs Text-to-Speech access (and Voices read access
   for the listing). Check that your plan's licence covers commercial use on a public website.
3. `npm run narration:dry-run` to review every line, then `npm run narration:generate -- --provider elevenlabs`
   (or `sarvam`). Clips land in `public/media/patterns/<slug>/<step>.<ext>` and `src/content/pattern-narration.json`
   is updated clip by clip; re-running skips existing clips (`--force` redoes them, and changing provider/voice
   regenerates that lesson so one lesson never mixes voices).
4. Clips made elsewhere can be dropped in with the same names (`.mp3/.m4a/.ogg/.wav/.webm`) and registered with
   `npm run narration:index`.
5. Listen to every clip before publishing. Admin → Settings → Integrations shows coverage (`x of 41 clips`).

## IPO Alerts (Upstox IPO API)

The IPO Alerts page (`/ipo`, in the main navigation) lists open, upcoming, recently closed and recently listed IPOs
from the Upstox IPO API (`GET /v2/ipos` and `GET /v2/ipos/{id}`, launched by Upstox on 23 May 2026). Signed-in
visitors can turn on a daily email ("an IPO opens today": mainboard, optionally SME) and set reminders on single IPOs
(an email on the opening day and on the last bidding day).

1. **Token.** Upstox → Developer Apps → **Analytics** tab → Generate Token. The Analytics Token is free and read-only
   (GET requests only; it cannot place orders or IPO applications). It is valid for **1 year**, and IPO data needs no
   static IP. Only one token is active per Upstox account: generating a new one revokes the old one. Add it in Vercel
   as `UPSTOX_ANALYTICS_TOKEN` (Sensitive; Production and Preview) and, for local work, in `.env.local`. Set a
   calendar reminder to renew it before it expires; Admin → IPO Alerts shows Upstox's error if it stops working.
2. **Emails.** These need:
   - `RESEND_API_KEY` and `EMAIL_FROM` (already set);
   - `SUPABASE_SERVICE_ROLE_KEY` (reads who signed up);
   - `CRON_SECRET` (any long random string, Production only).

   `vercel.json` schedules `/api/cron/ipo-alerts` daily at 02:30 UTC (about 08:00 IST; on the Hobby plan Vercel
   may run it up to an hour later). Cron jobs run on production deployments only.
3. **Check.** Admin → IPO Alerts shows:
   - the connection status and sign-up counts;
   - every IPO, with a **hide** switch;
   - recent runs.

   "Send today's alerts now" runs the job by hand. It never sends the same alert twice.
4. **Before going live, confirm with Upstox that showing its IPO data on a public website is allowed.** Their API
   terms don't clearly cover public display to people who aren't Upstox customers.

How the data is handled:
- **Caching.** Data is cached for 10 minutes (Next.js data cache, tag `upstox-ipos`), so visitor traffic never
  reaches Upstox directly. Only IPOs on the current lists get a page, so made-up addresses never reach Upstox either.
- **Storage.** The database stores sign-ups, reminders, hidden IPOs and a delivery log, not the IPO data itself
  (migrations `20261201072219` and `20261201072307`).
- **Local testing.** Outside production builds, `UPSTOX_API_BASE` points the app at a local stand-in server.

## Activation checklist

1. Add the env vars in Vercel (server-only ones without `NEXT_PUBLIC_`).
2. For payments also enable the `module.payments` flag (Admin → Settings) and add a `one_time` price.
3. For OTP: configure Supabase Auth → Phone, then enable `auth.mobile_otp`.
4. Check Admin → Settings → Integrations shows **Configured**, then run the test in DEPLOYMENT.md.

## Explicitly excluded

No WhatsApp (chat buttons, widgets, messaging automation, adapters, env vars or dependencies) and no AI
support (chatbots, learning assistants, AI customer support). These are not on the roadmap. The AI voice-over
above is pre-generated lesson narration, not an interactive AI feature.
