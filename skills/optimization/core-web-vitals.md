---
name: Core Web Vitals
description: Diagnose and fix Core Web Vitals — LCP, CLS, INP — with metric-specific causes and fixes, verified by lab and field measurement against thresholds.
tags:
    - optimization
tier: extended
---

# Core Web Vitals

Fix CWV per-metric: each vital has a small set of dominant causes and
standard fixes. Target thresholds: LCP ≤ 2.5s, CLS ≤ 0.1, INP ≤ 200ms
(p75, mobile).

## When To Use

- A vital is failing (lab or field); "page speed" work on a real page.

## LCP (largest contentful paint)

- Identify the LCP element (DevTools performance panel / LH opportunities).
- Usual causes & fixes: image too large/wrong format → sized, modern-format,
  `priority`/preload for the hero image; font blocking render → preload +
  `font-display: swap`; slow server/TTFB → caching/CDN (see
  `optimization/cache-optimization`); client-rendered hero → server-render
  it; critical CSS inlined, rest deferred.

## CLS (layout shift)

- Usual causes & fixes: images/media without dimensions → explicit
  width/height or aspect-ratio; web fonts swapping late → size-adjusted
  fallbacks (`font-display: optional` or metric-matched fallback); late
  injected content above the fold (banners, consent) → reserve space;
  async-rendered skeletons smaller than final content → match skeleton to
  layout; animations using layout properties → transform/opacity only.

## INP (interaction to next paint)

- Identify the slow interaction (web-vitals attribution); usual causes:
  long synchronous work in handlers → chunk with `scheduler.yield()` /
  move to transitions; huge list re-render on keystroke → debounce +
  virtualization/filter memoized; hydration-blocking interactivity →
  server-render more, ship less JS; third-party scripts stealing the main
  thread → defer/facade (YouTube/maps embeds).

## Method

- Workflow: MEASURE (baseline with real data) → IDENTIFY (the actual
  bottleneck, not the assumed one) → FIX → VERIFY (same command, same
  conditions; a win must beat run-to-run variance) → GUARD (CI budget or
  field monitor so the regression is detectable later).
- Two measurement lenses: synthetic (Lighthouse / DevTools trace —
  reproducible, CI-friendly) and field/RUM (`web-vitals` library, p75 mobile —
  validates that users actually got faster). A fix without re-measurement is
  a hypothesis.
- Pick what to measure from the symptom: slow first load → bundle size, TTFB
  in the network waterfall, render-blocking resources; sluggish interaction →
  long tasks (>50ms) on the main thread, re-render storms on keystroke; slow
  after navigation → data fetching and cache state.
- Measure field-first when possible (what real users see on mobile p75);
  lab for debugging. Fix one metric at a time, re-measure, watch the other
  two for regressions (lazy-loading the LCP image "fixes" TBT and kills LCP).
- Enforce budgets in CI (Lighthouse CI, bundle-size check) — a budget nobody
  re-checks is a wish.
- Revert neutral changes: an optimization that didn't beat the baseline is
  maintenance cost with zero payback. Log attempts (kept and reverted alike)
  so a dead idea isn't re-run next sprint.

## Checkpoints

- Failing vital identified with its dominant cause, not guessed.
- Metric-specific fix applied; before/after measured on the same setup.
- Other two vitals not regressed; mobile p75 considered.
- A guard exists (CI budget or field monitor); neutral optimizations reverted
  and attempts logged.

## Done-when

- The target vital is within threshold (or the report explains the remaining
  structural gap and its owner), verified by measurement.
