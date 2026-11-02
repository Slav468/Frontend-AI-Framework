---
name: Improve Lighthouse Score
description: Drive failing Lighthouse audits to green one at a time —
    baseline, fix LCP/CLS/INP in order, prove each delta.
tier: core
tags:
    - optimization
---

# Improve Lighthouse Score

Turn a red Lighthouse report into a prioritized fix list where every
change proves its points before the next begins.

## Purpose

Replace blind optimization with audit-driven order: baseline first,
biggest user-pain metric first, lab gains cross-checked with field data.

## When To Use

- A page fails Lighthouse budgets or a CI gate blocks on scores.
- Performance work needs a verifiable before/after per audit.

## Method

1. **Baseline on mobile throttled** — record every failing audit; that
   list is the work queue, nothing else.
2. **LCP first** — hero image optimized, render-blocking cut, LCP
   resource preloaded.
3. **CLS second** — dimensions on media, reserved ad slots, no late
   content above existing content.
4. **INP/TBT third** — split long tasks, defer non-critical JS,
   code-split routes, offload heavy work.
5. **One variable, one re-run** — confirm each delta in isolation;
   cross-check lab wins against field data (CrUX/RUM).
6. **Lock the thresholds in CI** — Lighthouse CI with score budgets on
   key routes keeps the win after attention moves on; a one-off local
   report is a snapshot, not a guard, and the score decays silently.

## Checkpoints

- Work queue equals the failing audit list — no extra "while at it".
- Mobile-throttled run is the gate; desktop is informational.
- Field data confirms lab gains stuck for real users.
- Score budgets asserted on CI; regressions fail the build, not the quarter.

## Done-when

- Every targeted audit improved with numbers; mobile run meets the
  agreed budget thresholds.
