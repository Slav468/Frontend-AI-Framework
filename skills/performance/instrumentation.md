---
name: Production Performance Instrumentation
description: >-
    Measure performance in production — RUM, web-vitals reporting, dashboards, and
    alerts — so regressions are detected in the field, not only in the lab.
tags:
    - performance
    - monitoring
tier: extended
---

# Production Performance Instrumentation

Lab measurements (Lighthouse, DevTools) prove a change _can_ be fast; field
measurement proves it _is_ fast for real users. Without production
instrumentation, regressions ship silently and are discovered only by support
tickets or churn.

## When To Use

- Shipping a user-facing application where real-user performance matters.
- Lab baselines exist (`skills/performance/measurement.md`) and you need field validation.
- Performance regressions must be caught before they affect many users.

## When NOT To Use

- Initial baseline measurement — use `skills/performance/measurement.md` first.
- Fixing render-blocking resources or payload — use
  `skills/performance/resource-optimization.md`.

## Method

### 1. Instrument field measurement

Add `web-vitals` (or equivalent) reporting LCP, INP, CLS, TTFB, and TBT at p75
to your analytics endpoint. Field data is the source of truth; lab data is for
debugging.

### 2. Send to a dashboard

Aggregate by page, device type, and connection. Track **p75** (75th
percentile), not just average — p75 is what Core Web Vitals uses and what the
worst-off users experience.

### 3. Set alert thresholds

Alert when p75 LCP > 2.5 s, INP > 200 ms, or CLS > 0.1 over a rolling window.
These map to the Core Web Vitals "good" thresholds.

### 4. Correlate with releases

Annotate deploys on the performance chart so a regression is tied to a
specific change, not a seasonal traffic shift.

### 5. Reproduce in lab

When a field regression is detected, reproduce it with Lighthouse / DevTools
and fix it (`skills/performance/resource-optimization.md`).

### Example (web-vitals reporter)

```ts
import { onLCP, onINP, onCLS } from 'web-vitals';

function sendToAnalytics(metric: { name: string; value: number }) {
    fetch('/__perf__', { method: 'POST', body: JSON.stringify(metric) });
}

onLCP(sendToAnalytics);
onINP(sendToAnalytics);
onCLS(sendToAnalytics);
```

## Checkpoints

- LCP, INP, CLS are reported from real users, not only lab tools.
- p75 is the tracked percentile, not mean / median.
- Alert thresholds match Core Web Vitals "good" thresholds.
- Deploys are annotated on the performance chart.
- Field regressions are reproduced in lab before a fix is shipped.

## Done-when

- Production performance is continuously measured, alerted on, and regressions
  are traceable to a specific deploy.

## See also

- `skills/performance/measurement.md` — lab + field baseline (the prerequisite).
- `skills/performance/resource-optimization.md` — fixes once a regression is confirmed.
- `skills/optimization/lighthouse.md` — lab auditing.
