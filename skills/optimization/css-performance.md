---
name: CSS Performance
description: CSS rendering performance — selector cost reality, paint-affecting properties, contain/content-visibility and critical CSS delivery.
tier: extended
tags:
  - css
  - performance
---

# CSS Performance

Modern browsers made selector matching cheap and layout expensive. CSS
performance work is about the render pipeline (style → layout → paint →
composite), not about micro-optimizing selectors.

## When To Use

- Long-task/style-recalc findings in the profiler, janky scroll, big DOM +
  heavy stylesheets, or deciding how to deliver CSS on a slow-to-interactive
  page.

## Where the cost really is

- **Layout-triggering properties** are the expensive ones: `width`,
  `height`, `top`, `margin`, `font-size` — changing them invalidates layout
  for the subtree. Prefer **composite-only** animation: `transform`,
  `opacity` (`skills/scss/animations`). Animating anything else needs
  `will-change` justification and a measured reason.
- **Selector cost is near-zero in modern engines** — but *match count* isn't:
  a universal selector over 50k DOM nodes still costs. Real wins come from
  fewer nodes (DOM size) and flatter specificity, not from hand-optimizing
  `.nav ul li a` → `.nav-link` (do the latter for readability anyway —
  `skills/scss/reduce-specificity`).
- **Style invalidation** grows with descendant combinators touching wide
  subtrees — `:has()` on a container re-checks on every child mutation: cap
  its scope (`skills/scss/modern-css` guardrails).

## The big levers

- **`content-visibility: auto` + `contain-intrinsic-size`** — skip rendering
  offscreen sections (long feeds, docs); often the single largest scroll
  win. Set a realistic intrinsic size to avoid scrollbar jumps.
- **`contain: layout paint`** (or `container-type`, which implies it) on
  widgets — a change inside a contained component cannot invalidate the
  page.
- **Critical CSS**: inline the above-the-fold CSS (~10–20KB) in `<head>`,
  load the rest async (`media="print"` swap / `rel=preload`+`onload`);
  render-blocking stylesheets are a direct LCP hit
  (`skills/optimization/core-web-vitals`). Frameworks (Next/Astro) extract
  per-route CSS automatically — verify, don't assume.
- **CSS size itself**: dead styles ship cost (parse + match) — audit with
  coverage tooling; theme layers (`skills/scss/theme-system`) tend to
  accumulate unused token-driven variants.

## Rules

- Perf claims measured in DevTools Performance panel (style-recalc/layout
  rows), not reasoned (`skills/performance/measurement`).
- `will-change`, `contain`, `content-visibility` each carry a comment naming
  the measured problem they solve; removed when the problem is gone.
- No layout properties in animation loops; transform/opacity only.
- Fonts: `font-display: swap` + subsetted files (`skills/optimization/font-optimization`)
  — text rendering blocks nothing.

## Checkpoints

- Animations composite-only; layout properties untouched in hot paths.
- Offscreen content gated by `content-visibility` where the page is long.
- Critical CSS inlined, the rest non-blocking; dead CSS audited.

## Done-when

- Profiler shows style/layout time within budget on target pages, scroll is
  compositor-driven, CSS delivery is non-blocking, and every containment
  directive maps to a measured problem.

Source material: [Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru) (MIT), adapted.
