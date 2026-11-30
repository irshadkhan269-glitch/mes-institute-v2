# 30-Day Bootcamp: instructor review checklist

Everything below is a **draft**. Lessons and quizzes are loaded as Draft (staff only). Publish each one in Admin →
Lessons / Admin → Assessments after review. Editing in the admin panel is the source of truth from then on; the files
in this folder are the original drafts.

## 1. Decisions to confirm (defaults chosen for the draft)

| Decision | Draft default | Where to change |
|---|---|---|
| Challenge length | 30 logged days, one entry per IST calendar day | Admin → Courses → bootcamp → "Trading challenge: days" |
| Max risk per trade | 1% of the student's challenge capital | same page, "max risk per trade (%)" |
| Minimum reward-to-risk | 1:2 | same page, "min reward-to-risk" |
| Certificate needs the completed log | Yes | same page, checkbox |
| No-trade days (with a reason) count as a day | Yes | lesson 1.1, 1.2, 1.4 text + log behaviour |
| Short trades allowed in the challenge | Yes, intraday only in the cash segment (the log accepts long and short) | lessons 1.2, 2.3, 5.2; tell us if shorts should be blocked |
| Cash segment only, no F&O, no margin or leverage | Yes | lesson 1.2 (rule 5) |
| At most one new trade per day | Yes | lesson 1.2 (rule 6) |
| Module checks | 5 questions, pass 60%, 10 attempts, not required for the certificate | Admin → Assessments |
| Final assessment | 25 questions, pass 70%, 3 attempts, required for the certificate | Admin → Assessments |

Rule breaks (risk over the limit, reward-to-risk below 1:2) are **shown, not blocked**: the student can still log what
they actually did, and the day counts as logged but not as a "rules kept" day.

## 2. Legal / compliance review (before launch)

- Real-money format: students trade their own money in their own broker accounts. The lessons and the Challenge page
  carry risk warnings, and MES Institute never gives trade calls. Your lawyer should confirm this format, the wording
  of the risk warnings, and how staff may comment on students' logs (coaching discipline, never suggesting trades).
- Lessons quote one statistic: SEBI studies found roughly nine in ten individual equity F&O traders lost money
  (lessons 1.1, 8.4 and the course description).
- Worked examples use hypothetical stocks ("Stock A") and example capital amounts (₹40,000, ₹50,000, ₹60,000,
  ₹75,000, ₹1,00,000), each labelled "as an example only".
- No lesson names a real company or current market level.

## 3. Facts the writers flagged for checking

- 1.3: GTT orders are held by the broker and usually send a limit order when triggered; some brokers offer OCO-style
  GTTs; bracket/cover orders are usually intraday-only and some brokers have withdrawn them; not every broker offers
  SL-M for every trade type.
- 2.1: Nifty 50 has 50 companies and Sensex 30, both free-float market-cap weighted.
- 2.2: depositories send consolidated account statements; students usually receive exchange/depository messages.
- 2.3: short selling in the cash segment is practical only intraday for most individuals; brokers usually square off
  open intraday positions near the close and some charge for it.
- 2.4: the ₹40 round-trip charge is an illustration, not a real rate.
- 3.1: "a 5-minute chart prints 75 candles, a 15-minute chart 25" (375-minute session from 9:15 am).
- 3.x: common guidelines written as guidelines (hammer wick at least twice the body; morning star third candle closes
  at least halfway into the first).
- 4.4: RSI 14 with 70/30, MACD 12/26/9; the Trading Lab has no MACD, so there is no MACD exercise.
- 6.2: ATR "often" 14 periods; round numbers attract orders.
- 7.3: chance of at least one run of 4+ losses in 30 trades: about 64% at a 50% win rate, about 86% at 40%
  (independent trades assumed, stated in the lesson).
- 8.2: results dates appear in corporate announcements on the NSE and BSE websites; sectoral indices are shown there.
- Try it sections name specific Trading Lab features (crosshair OHLC readout, pattern guides, SMA 20, EMA 9, RSI 14,
  Volume, Support / Resistance). If the Lab changes, these need editing.

## 4. Still needed from MES Institute

- Instructor name and bio (only a confirmed instructor).
- Price and access period.
- Videos, if any lessons should have them (Admin → Lessons → Secure video provider).
- The old placeholder lessons ("DEMO lesson …"), their test progress and all three demo resource links were
  deleted on 24 Nov 2026 at your request. The course has no downloadable resources yet; add them per lesson in
  Admin → Lessons → Materials.

## Re-generating

`node scripts/bootcamp-content.mjs check` validates these files. `sql <out.sql>` writes an idempotent load script
that only inserts missing drafts; `--refresh-drafts` also overwrites lessons/quizzes that are still drafts (never
published ones); `--dry-run` rolls everything back.
