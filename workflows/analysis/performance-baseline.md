---
name: Performance Baseline
type: workflow
category: analysis
---

# Performance Baseline

## When to use

- Before any performance work: "fast enough" must be defined by numbers,
  not feelings.
- A suspected regression needs a before/after comparison.

## Category specifics

- Measure twice: synthetic (Lighthouse / DevTools trace — reproducible,
  CI-friendly) and field/RUM when available (`web-vitals`, p75 mobile).
- Record the exact conditions: device profile, network throttling, URL, date —
  a baseline without conditions cannot be compared against later.
- Capture the metrics that matter for the task: CWV (LCP/CLS/INP), TTFB,
  bundle size, or the specific interaction under investigation.
- Confirm the regression is real before chasing it: run beyond variance.

## Done-when

- A written baseline exists with method, conditions and numbers, and the
  worst offender is identified as a candidate to fix.
