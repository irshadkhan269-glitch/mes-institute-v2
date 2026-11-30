# 30-Day Bootcamp: writing brief

Drafts for the MES Institute **30-Day Practical Stock Market Bootcamp**. Every lesson is a draft that the institute's
instructor reviews before publishing.

## How the bootcamp works

The bootcamp is a **30-day SL & Target trading challenge**:

- For 30 logged days, students make at most one trade per day **in their own broker account** (real money, cash
  equity segment). Every trade must have a stop-loss and a target fixed **before** entry.
- **Students choose their own setups** using the rules MES Institute teaches. MES Institute never gives trade calls,
  tips or specific buy/sell levels.
- Each day they record the plan, the result and a short review in the **Challenge log** on the student platform
  (Academy → Challenge). A logged "no trade" day, with a reason, also counts as a day.
- The 8 modules are **self-paced study alongside the trading**, not a day-by-day schedule. Never write "Day 7: …".
- Completion is measured by **following the rules**, not by profit.

## The challenge rules (draft defaults, the instructor may change them)

1. Plan before you trade: log instrument, direction, entry, stop-loss, target and quantity before entering.
2. Every trade has a stop-loss and a target, decided before entry. Never widen a stop-loss; you may tighten it.
3. Risk at most **1% of your challenge capital** on any trade (risk = |entry − stop-loss| × quantity).
4. Planned reward-to-risk of at least **1:2** (distance to target at least twice the distance to stop-loss).
5. Cash equity segment only: no futures and options, no margin or leverage.
6. At most one new trade per day.
7. Review every trade the same day: outcome, whether you followed the plan, one lesson learned.
8. Only trade with money you can afford to lose. Challenge capital is chosen by the student; never suggest an amount.

## Output format (parsed by a script, so follow it exactly)

One file per module, e.g. `content/bootcamp/m2-market-basics.md`. Blocks start with a line `=== MODULE`,
`=== LESSON` or `=== QUIZ`. Header lines are `key: value`. A blank line ends the header; the rest of the block is
the body.

```
=== MODULE
position: 2
title: Market Basics
summary: How Indian equity markets work, who participates and how orders become trades.

=== LESSON
title: What a stock market is for
summary: One sentence, at most 200 characters.
minutes: 8

Lesson body here …

=== QUIZ
title: Market Basics check
description: Five questions on this module. One correct answer each.

Q: Question text?
A: Wrong option
A*: Correct option (exactly one per question)
A: Wrong option
A: Wrong option
E: One or two sentences explaining why the correct answer is right.

Q: Next question …
```

Quiz: exactly 5 questions per module, 4 options each, exactly one `A*`. Vary the position of the correct option.
Test understanding and application (small worked numbers are good), not trivia or dates.

## Lesson body: what the renderer supports

The student page renders **only**:

- paragraphs separated by a blank line (single line breaks inside a paragraph are kept),
- `## ` and `### ` headings on their own line, with a blank line before and after,
- bullet lists where **every** line of the block starts with `- `.

Do not use bold, italics, backticks, links, tables, block quotes, HTML or emoji: they show as raw characters.
Numbered steps are fine as plain lines inside one paragraph ("Step 1: …" on separate lines). Formulas go on their
own line in plain text, e.g. `Quantity = (Capital × Risk %) ÷ (Entry − Stop-loss)` without the backticks.

Each lesson: 500–800 words. Start straight in (no "In this lesson we will…"). Use 2–4 `## ` sections. End with
`## Key takeaways` (3–4 bullets). Where it fits, add a short `## Try it` section pointing to the Trading Lab (the
site's free simulator with stop-loss and target orders) or to the Challenge log.

## Voice

Clear, calm, direct and practical, written for a motivated beginner in India. Short paragraphs. Explain each term the
first time it appears. Use ₹, NSE/BSE and IST. No hype, no exclamation marks, no fear-mongering.

## Hard rules (non-negotiable)

- Write "MES Institute". Never expand or explain the letters "MES".
- No promises or implications of profit, income, returns, success rates or "financial freedom". No testimonials,
  student stories or invented statistics.
- No trade recommendations. Examples use **hypothetical** instruments ("Stock A", "a ₹480 stock") and made-up
  prices. Do not name real listed companies in trading examples. Naming indices (Nifty 50, Sensex) and institutions
  (SEBI, NSE, BSE, NSDL, CDSL, clearing corporations) is fine.
- Do not say or imply that MES Institute or this course is registered with, approved by, or certified by SEBI or
  NISM.
- Facts: only use well-established ones. If unsure about a number, leave it out. Do not quote brokerage, tax, STT or
  stamp-duty rates (they change); tell students to check their broker's contract note instead. Safe facts: regular
  NSE/BSE equity session 9:15 am–3:30 pm IST with a pre-open session from 9:00 am; most equity trades settle on T+1;
  SEBI studies have found that roughly nine in ten individual traders in equity futures and options lost money.
- Never mention WhatsApp, Telegram groups, chatbots or AI assistants.
- Not personal advice: frame everything as education and method.
