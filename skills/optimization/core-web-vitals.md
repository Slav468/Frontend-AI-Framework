---
name: Core Web Vitals
description: Diagnose and fix Core Web Vitals — LCP, CLS, INP — with metric-specific causes and fixes, verified by lab and field measurement against thresholds.
tags:
  - optimization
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

- Measure field-first when possible (what real users see on mobile p75);
  lab for debugging. Fix one metric at a time, re-measure, watch the other
  two for regressions (lazy-loading the LCP image "fixes" TBT and kills LCP).

## Checkpoints

- Failing vital identified with its dominant cause, not guessed.
- Metric-specific fix applied; before/after measured on the same setup.
- Other two vitals not regressed; mobile p75 considered.

## Done-when

- The target vital is within threshold (or the report explains the remaining
  structural gap and its owner), verified by measurement.
