---
name: Performance Audit
description: Audit performance measurement-first — profile, isolate the dominant bottleneck (bundle, network, render, images, fonts), fix it and prove the delta with
numbers.
tier: core
tags:
  - optimization
---

# Performance Audit

No fix before a measurement proves the bottleneck. Speculative optimization
is a finding, not a contribution.

## When To Use

- A page/feature is measurably slow (LCP/CLS/INP, long tasks, big bundle).
- "Make it faster" without numbers — the first deliverable is numbers.

## Method

1. **Baseline**: measure the real thing — Lighthouse (lab) + field data if
   available (CrUX/RUM). Record LCP, CLS, INP, TBT, bundle size, request
   waterfall. A number with no baseline is an anecdote.
2. **Isolate the dominant bottleneck** with the right tool: bundle analyzer
   (what's in the JS?), network waterfall (what blocks?), React profiler
   (what re-renders?), performance panel (long tasks, layout shifts).
3. **Fix the biggest cost first**, smallest change that moves the number:
    - _Bundle_: dedupe deps, dynamic-import heavy widgets/routes, drop
      moment/lodash-style imports for native/tree-shakable equivalents.
    - _Network_: image formats + sizes (`next/image`-style), font
      `font-display` + preload, defer non-critical third-parties.
    - _Render_: memoize only profiler-proven hot paths, stabilize keys/props,
      virtualize long lists.
    - _Caching_: see `optimization/cache-optimization`.
4. **Re-measure the same way**. Report before → after with the same metric,
   same environment. If the delta isn't measurable, revert or state why it
   still ships.

## Guardrails

- Never trade correctness or a11y for speed without flagging it (lazy-loaded
  content that breaks SEO or keyboard flow is a regression elsewhere).
- One bottleneck per iteration; stacking five fixes makes attribution
  impossible.
- Document the measurement setup so the next person reproduces it.

## Checkpoints

- Baseline + tool-measured bottleneck identified before any change.
- Fix is minimal and attributed; before/after numbers reported.
- No regression to correctness, a11y or SEO introduced by the fix.

## Done-when

- The dominant bottleneck is fixed with a measured delta (before → after),
  and the report states what was measured, how, and what improved.
