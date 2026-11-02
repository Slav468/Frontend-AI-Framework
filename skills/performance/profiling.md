---
name: Performance Profiling
description: Local profiling workflows for diagnosing slowness — Chrome DevTools Performance panel, Node.js --inspect, memory snapshots, and Lighthouse CI in local dev.
Use before and after optimization to find the bottleneck.
tier: core
tags:
  - performance
  - profiling
  - debugging
---

# Performance Profiling

Lab baselines (`skills/performance/measurement.md`) and production instrumentation (`skills/performance/instrumentation.md`) tell you _that_ something is slow. Profiling
tells you _where_ — which function, which component, which asset, and why. Use it to turn "slow" into a specific, fixable root cause.

## When To Use

- "It's slow" without numbers — profile to find the real bottleneck before touching code.
- Optimizing a specific component or route and you need to know what dominates the cost.
- Comparing two implementations: profile both, pick the better.
- Investigating memory leaks: take snapshots before/after heavy operations.
- Local reproduction of a production regression detected by `skills/performance/instrumentation.md`.

## When NOT To Use

- You already have a reproducible lab baseline and understand the bottleneck — go straight to `skills/performance/resource-optimization.md`.
- You are investigating an a11y issue or a11y measurement — use the `skills/accessibility/*` skills instead.
- No dev tooling is available in the target environment (e.g., production-only bug) — use instrumentation or field data first.

## Method

### 1. Choose the right tool for the workload

| Workload                              | Primary tool                                                              |
| ------------------------------------- | ------------------------------------------------------------------------- |
| Rendering, layout, scripting, paint   | Chrome DevTools **Performance** panel (record, read flamegraph)           |
| Network loading, TTFB, asset transfer | DevTools **Network** tab + `skills/performance/measurement.md` waterfalls |
| Memory leaks, GC pressure             | **Memory** tab: heap snapshots, allocation profiling                      |
| Node.js server logic                  | `node --inspect`, Chrome DevTools **Node.js** target                      |
| Automated PR checks                   | **Lighthouse CI** (`npm run lhci`) — local or CI run                      |

### 2. Reproduce reliably

- Same page, same device profile, same network emulation (Fast 3G or offline).
- Clear cache / reload to get a cold-start baseline.
- Record **before** the change; take a second recording **after** — never compare to memory or published numbers from another session.

### 3. Read the flamegraph

- Sort by **Self Time** (exclude scripting overhead, focus on rendering/paint/layout).
- Look for: a single expensive component, repeated layout, large payload, synchronous script, or excessive DOM depth.
- Don't optimize what is already fast — check the slowest 20% of the recording first.

### 4. Memory profiling

- Take a heap snapshot, perform the suspected leak action, take another snapshot.
- Compare **Detached DOM nodes** or **closure variables**; large deltas with retained sizes indicate a leak.
- Confirm with allocation sampling if uncertain.

### 5. Verify with a controlled experiment

- Change one variable at a time (component variant, lazy-load strategy, fetch priority, asset format).
- Re-profile; confirm the delta is real and measurable, not noise.
- Log both recordings (screenshots + flamegraph snippet) so the result is reproducible.

## Checkpoints

- [ ] Baseline recording captured **before** the change.
- [ ] Flamegraph or snapshot examined for the actual bottleneck, not just a number.
- [ ] Recording method, device profile, and network conditions documented.
- [ ] After-change recording compared to before-change on the same recording path.
- [ ] Memory: before/after snapshot compared for detached nodes if a leak is suspected.
- [ ] Root cause stated explicitly (component/function/resource) — not "UI is slow."

## Done-when

- A controlled profiling session (before/after) shows the real bottleneck with evidence: flamegraph snippet, heap snapshot delta, or network waterfall excerpt.
- The fix is expected to reduce the identified metric by the claimed amount, and a re-run confirms no regression.

## See also

- `skills/performance/measurement.md` — lab + field baseline (prerequisite).
- `skills/performance/resource-optimization.md` — the fix once the bottleneck is identified.
- `skills/performance/instrumentation.md` — production validation after the fix.
- `skills/accessibility/implementation.md` — if the slowness correlates with a11y patterns (e.g., excessive aria updates).
