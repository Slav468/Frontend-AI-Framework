---
name: Typography
description: Typographic system — type scale, fluid sizing, line-height and measure rules, variable fonts and font loading.
tier: extended
tags:
  - css
  - design
---

# Typography

Typography is the biggest visual system on any page. The craft is a scale
that holds across breakpoints, honest line-heights, and font loading that
doesn't fight the user.

## When To Use

- Building/auditing a type scale, choosing fluid type, wiring variable fonts,
  or fixing text rendering issues (FOIT/FOUT, rhythm, measure).

## The scale

- A named scale (body / small / h1–h4) as **tokens** — ad-hoc sizes within
  components are review flags (`rules/styling/design-tokens.md`). Steps are
  deliberately related (e.g. 1rem / 1.125 / 1.25 / 1.5 / 2 / 3 rem —
  modular or hand-tuned, but consistent).
- **Fluid type with clamp** for headings:
  `font-size: clamp(1.75rem, 1.2rem + 2.5vw, 3rem)` — floor = the small-screen
  size, ceiling = the large-screen size; body text usually stays fixed-size
  (fluid body text hurts readability at the extremes)
  (`skills/scss/responsive-layout`).
- All sizes in `rem` (`rules/styling/css.md` "All lengths in rem") — user
  font-size preference must scale the whole system.

## Line height, measure, rhythm

- Line-height inversely proportional to size: body 1.5–1.7, headings
  1.1–1.25. Unitless values only (inherit correctly).
- **Measure** (line length): 45–75 characters body text; cap content width
  with `max-inline-size: 60ch` — the cheapest readability win there is.
- Vertical rhythm: spacing between text blocks from the spacing token scale,
  not per-component magic numbers; adjacent headings need tighter top
  spacing than body-follows-body (margin-trim or explicit rules).

## Fonts

- **Variable fonts** when available: one file, full weight range —
  `font-weight` becomes continuous (design freedom, fewer requests). Check
  the axis table (`wght` at minimum; `opsz` for display faces) and
  `font-optical-sizing: auto`.
- **Font stack**: system fallback matching metrics where possible
  (`size-adjust`/`ascent-override` on `@font-face` to reduce layout shift of
  the swap).
- **Loading**: `font-display: swap` (visible fallback, swap when ready —
  FOIT hurts users more than FOUT); preload only the 1–2 primary weights
  actually used above the fold; subset (woff2, unicode-range for multi-script)
  (`skills/optimization/font-optimization` owns the perf contract).

## Rules

- Type scale tokens are the only font-size source; fluid clamp only on
  display/heading steps.
- No all-caps body text, justified text without hyphenation, or text
  below ~14px equivalent without a stated data-density reason.
- Real content tested — the scale audited with actual language content, not
  lorem (longer scripts change everything).

## Checkpoints

- Scale tokens cover every font-size in the diff; no raw sizes.
- Line-height unitless and inverse to size; measure ≤ 75ch.
- Variable font axes declared and used; font-display swap, no FOIT.

## Done-when

- The page reads through a consistent token-driven scale that respects user
  font-size settings, headings scale fluidly within bounds, and fonts load
  without blocking or layout-shift surprises.

Source material: [Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru) (MIT), adapted.
