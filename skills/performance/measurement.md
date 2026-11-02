---
name: Performance Measurement
description: Establish a performance baseline — Core Web Vitals thresholds, lab + field measurement, and reproducible metrics before any optimization.
tier: core
tags:
    - performance
---

# Performance Measurement

"Make it faster" without numbers is not a task. The first deliverable is a reproducible baseline: Core Web Vitals measured both in the lab (Lighthouse/DevTools)
and in the field (CrUX/RUM, p75 mobile).

## Core Web Vitals thresholds

Target these at the **75th percentile of mobile field data**:

| Metric | Good     | Needs improvement | Poor     |
| ------ | -------- | ----------------- | -------- |
| LCP    | ≤ 2.5 s  | ≤ 4.0 s           | > 4.0 s  |
| INP    | ≤ 200 ms | ≤ 500 ms          | > 500 ms |
| CLS    | ≤ 0.1    | ≤ 0.25            | > 0.25   |

## When To Use

- Any "improve performance" request — the first step is measurement, never a fix.
- Before and after every optimization to prove the delta.
- CI performance budgets must be grounded in these numbers.

## Method

1. **Field first (what real users see):** `web-vitals` library reporting to your analytics, or CrUX if available. Capture LCP, INP, CLS, TTFB, and TBT at p75 mobile.
2. **Lab for debugging:** Lighthouse CI or Chrome DevTools Performance panel. Reproducible, CI-friendly, but not a substitute for field data.
3. **Record the waterfall:** network tab showing render-blocking resources, TTFB, and asset sizes.
4. **Re-measure identically:** same tool, same device profile, same network conditions before claiming a fix.
5. **Log attempts:** kept and reverted optimizations alike, so a dead idea isn't re-run next sprint.
6. **Segment before you trust the average:** a page "fine at p75" can
   hide a route, device class or geography in the tail — slice field
   data by route and template before declaring the baseline healthy;
   each template gets its own budget.

## Checkpoints

- [ ] Baseline LCP/INP/CLS recorded with source (field or lab).
- [ ] Measurement is reproducible (same command, same conditions).
- [ ] Mobile p75 is the target, not desktop average.
- [ ] Other two vitals checked for regression when fixing one.
- [ ] Field data sliced per route/template; budgets set per template.

## Done-when

- A baseline report exists with LCP, INP, CLS values, measurement method, and environment — ready to compare against after any change.

## See also

- `skills/optimization/core-web-vitals.md` — per-metric fixes once the baseline exists.
