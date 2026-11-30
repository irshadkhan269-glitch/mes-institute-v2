# MES Institute — Design System

Premium, intelligent, trustworthy, futuristic — and clearly educational. Calm light or dark surfaces; one
logo-green accent used with intent; large confident display type; purposeful motion carries the drama so the UI
can stay quiet.

## Signature

1. **The trade plan (homepage hero, 28 Nov 2026).** "Build Skills. / Develop Discipline. / Master Trading." (the
   tagline; also the link-preview title and image), with "Know your exit before you enter." opening the intro. Beside the headline sits an
   example trade plan: capital, a risk-per-trade slider (0.5–2%), entry and stop, and the position size that follows
   (whole shares, so the loss at the stop never goes over the budget), with the result at the stop (−1R) and at the
   target (2R). Behind the card a simulated chart draws the same plan — target and stop zones grow out of the entry
   line — and plays three runs in a loop: target reached (+2R), stopped out as planned (−1R), target reached. The risk
   setting cycles until the visitor takes the slider. Labelled "Example" and "Illustration · simulated prices · not a
   trade signal". Code: `PlanHero.tsx`; maths and price paths in `plan-hero-data.ts` (tested). The earlier 3D hero
   (`HeroSection.tsx`, `TradePlanScene.tsx`) is still in the codebase but no longer on the page.
2. **The stacked learning deck.** Five large cards that stack like a deck as you scroll: the active card
   expands, earlier cards compress into dimmed title strips above, upcoming cards wait as strips below.
3. **Pattern lessons.** A video-like player where the chart draws itself chapter by chapter: candles grow in,
   then necklines, labels, breakout markers and measured-move arrows draw on. Captions sit over the picture from
   640px up and under it on phones; transcript beside it on desktop; AI voice-over with a quiet music bed underneath.

## Colour tokens (`src/app/globals.css`) — MES palette, light + dark (28 Nov 2026)

The site follows the visitor's device setting (light or dark) and remembers a choice made with the sun/moon switch
in the header (`ThemeToggle`, stored as `mes.theme`; a tiny script in `<head>` applies it before first paint).
`html[data-theme]` holds the mode; any element can force one with `data-theme="dark"` (used only by the closing
"Start with the fundamentals" band). The homepage hero and the chart-lesson player are SVG drawn with these tokens, so they
follow the theme with no extra code. The theme script is rendered by
`ThemeScript` in `<head>` (Next.js "preventing flash before hydration" pattern).

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg-deep` | `#EEF0F3` | `#0E1014` | Page background |
| `--bg` | `#F7F8FA` | `#121419`* | Alternate sections |
| `--card` | `#FFFFFF` | `#171A20` | Cards |
| `--card-2` | `#F7F8FA` | `#1C1F26` | Halka panel |
| `--fg` | `#15181C` | `#E7E9EC` | Main text |
| `--muted` | `#69717D` | `#9AA3AE` | Grey text |
| `--faint` | `#9AA1AB` | `#6F7883` | Aur halka text (decorative only) |
| `--line` / `--line-strong` | `#E2E5EA` / `#D3D8DF`* | `#2A2F37` / `#353B45`* | Borders |
| `--accent` | `#39E27A` | `#39E27A` | Logo green: buttons, fills, focus rings |
| `--accent-ink` | `#08110D` | `#08110D` | Text on green; logo dark box |
| `--brand` | `#0A7A45`* | `#39E27A` | Green **text** and links (`text-brand`) |
| `--buy` / `--sell` | `#2659E6` / `#E8590C` | `#4B7BFF` / `#FF7A33` | Buy (long) / sell (short) in the simulator |
| `--profit` / `--loss` | `#0D8A4F` / `#D1323C` | `#2FBF78` / `#F0565F` | Green / red candles, P&L, support / resistance |
| `--xp` / `--gold` | `#7A4FF0` / `#F0B100` | `#9B7BFF` / `#F5C33B` | XP, levels / badges, streaks (EMA line uses XP) |
| `--gold-text` | `#8A6300`* | `#F5C33B` | Gold as text (`--warn`) |
| `--*-soft` | `#E8EEFD` `#FDEEE6` `#E3F4EA` `#FBE6E7` `#EFE9FE` `#FFF7E0` | `#18233F` `#33200F` `#10291C` `#33161A` `#251D42` `#2E2610` | Backgrounds behind badges and highlights (buy, sell, profit, loss, xp, gold) |
| `--ink` | `#15181C` | `#FFFFFF` | Base for subtle overlays: `bg-ink/[0.04]`, `border-ink/10` |

\* Derived shades the palette doesn't name: in-between section/border tones, and green/gold text deepened to reach
4.5:1 contrast on the light page (`#0D8A4F` text is 3.9:1 on `#EEF0F3`).

Rules: use tokens, never fixed hex in components (charts use `var(--profit)` etc. inside SVG attributes). Green
*fills* use `accent`, green *text* uses `brand`. Overlays use `ink`, not `white`. Red text on the pale loss fill uses
`color-mix(in srgb, var(--loss) 80%, var(--fg))` (5.6:1 in light mode; brighter in dark). The OG image can't read
CSS variables, so it repeats the dark palette values (as does the unused 3D hero scene). Selection colour is the accent at 35%.
Known: `--muted` (`#69717D`) on the light page is 4.3:1, just under the 4.5:1 guideline for small text.

## Typography

| Role | Family | Size | Line-height | Tracking | Weight |
|---|---|---|---|---|---|
| `.plan-hero-title` (hero H1) | Space Grotesk | `clamp(32px, 10.4vw, 64px)`; from 1024px `clamp(40px, 4.2vw, 62px)` | 1.0 | −0.045em | 500 |
| `.display-2` (section H1/H2) | Space Grotesk | `clamp(36px, 5.2vw, 76px)` | 0.98 | −0.04em | 500 |
| `.display-3` (card headlines) | Space Grotesk | `clamp(28px, 3.4vw, 48px)` | 1.04 | −0.035em | 500 |
| Body / `.lede` | Inter | 16px / `clamp(16px, 1.25vw, 18px)` | 1.6 | 0 | 400 |
| `.eyebrow` / `.mono` labels | JetBrains Mono | 10–12px uppercase | 1.2 | +0.16–0.22em | 400–500 |
| Market metrics | JetBrains Mono, `tabular-nums` | 11–22px | — | — | 400–500 |

Section headlines are two-tone: first phrase in `--fg`, second in `--muted`. The hero's third line, "Master
Trading.", is in `--brand` green; the sizes keep "Develop Discipline." (≈ 8.2em wide) on one line from 320px up.
Fonts load through `next/font` with `display: swap` (no layout shift, no third-party requests at runtime).

## Surfaces & components

- **One material:** `.glass` (navy gradient + 14% border + 16px blur) for nav, dropdowns, secondary CTAs and
  floating UI. `.panel` (card colour, 8% border, 24px radius) for content cards.
- **Buttons are pills.** Primary: emerald fill, dark ink, arrow in a contrasting circle that nudges on hover.
  Secondary: glass. Admin/academy dense UI uses `Button` from `src/components/ui/button.tsx` (shadcn/ui pattern, CVA variants).
- **Radii:** pills for actions, 12–16px inputs, 20–28px cards, 36px feature banners.
- **Grain:** `.grain` overlay at 6% opacity (made for the earlier 3D hero; the current hero uses grid lines only).
- **Grid lines:** `.grid-lines` (64px emerald hairlines at 6%) behind section heroes, masked with radial gradients.
- Primitives in `src/components/ui/`: `Button`, `Input`, `Textarea`, `NativeSelect`, `Label`/`Field` (label + error/hint wiring), `Badge`, `Card`, `Alert`.

## Layout

- Container `.container-x`: max 1320px; gutters 20 / 40 / 56px.
- Section rhythm: 96px mobile, 128–144px desktop.
- Floating pill navigation (glass after 24px scroll), dropdowns for secondary pages, full-screen mobile menu
  with scroll lock and Escape/resize close.

## Motion

| Moment | Values |
|---|---|
| Hero | Copy rises in with CSS only (`hero-line` / `hero-rise`, 0–660 ms stagger), so it shows without JavaScript. Plan zones grow out of the entry line (0.9 s) as the target and stop lines draw on. Each run lasts 9 s: the price path draws over the first 78% (eased), the outcome tag appears, then it fades. Risk cycles 0.5 → 1 → 2 → 1% every 2.8 s until the slider is used; the share count eases to its new value in 0.7 s. Everything pauses while the hero is off-screen or the tab is hidden. No scroll pinning. |
| Stacked deck | Scroll-driven on **every screen size** (≥ 520px tall): pinned, scrub 0.7, `labelsDirectional` snap (0.2–0.6 s), power2.inOut entrance, previous cards scale 1 − 0.018·depth with a shade up to 60%. Strips 44–64px from viewport height; cards under 520px tall use a compact layout (headline, clamped description — hidden on phones — CTA, visual). Card visuals use container queries so they adapt to their own width. |
| Scroll reveals | y 28px, 0.9 s, power3.out, 80 ms stagger, once at 85% viewport. |
| Hovers | ≤ 300 ms colour/translate; `:active` scale 0.97. |
| Lesson audio | Music bed (original, 92 BPM, warm pads + plucked arpeggio + soft beat) fades in over 0.9 s on play, ducks to gain 0.07 while the narrator speaks (≈ 17 dB under the voice), rises to 0.13 between lines and 0.2 with captions only; fades out in 0.3 s on pause and 1.6 s at the end. Toggle (♪, key B) remembered per browser; on by default, starts only after the viewer presses play. |
| Pattern lessons | Per chapter: new candles ease in over ≤ 62% of the chapter (≈ 9 candles/s), annotations draw 0.9 s after; 0.55 s pause after each narrated clip; captions-only pace ≈ 2.6 words/s (min 4 s). Reduced motion: each chapter jumps to its end state. Annotation colours: emerald = bullish/target, `#7FB6FF` = structure lines, `#FF6B6B` dashed = invalidation. |

**Reduced motion:** the hero shows the finished first run (target reached) with no loop, the risk setting doesn't
cycle and the share count changes instantly; copy is visible immediately, the deck becomes a tap-to-open accordion (also used on screens under 520px tall),
reveals are skipped, CSS transitions are disabled globally.
**Without JavaScript:** the hero copy and plan card are server-rendered and animate in with CSS; the chart shows its
zones, lines and labels, and the price path starts once scripts load.

## Performance (hero)

The hero is SVG and HTML only — no WebGL or canvas — so it needs no device tiers. One `requestAnimationFrame` loop
updates a single path, the dot and its price tag, and stops while the hero is off-screen (IntersectionObserver) or the
tab is hidden. On phones (under 640px) the chart box is 460:420 with `preserveAspectRatio="xMaxYMid slice"`, so it
crops the left of the price history and the plan draws about 30% larger; its labels and outcome tags are scaled 1.2×.

## Accessibility

Skip link, landmarks, visible emerald focus rings, labelled controls, `aria-expanded` on dropdowns/strips,
`inert` on collapsed accordion bodies, keyboard-operable chart (arrow keys), `aria-live` on simulated order
table, decorative hero chart `aria-hidden` (the card gives the same figures as text), a native range slider with
`aria-valuetext` ("1% of capital, ₹1,000") and the share count announced politely once the visitor changes the risk,
contrast ≥ 4.5:1 for body text on all surfaces (except the light-mode grey noted above).
