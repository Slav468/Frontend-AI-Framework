---
name: Scalability Review
description: Assess whether the codebase/feature survives growth — more code, more data, more people — and identify the first walls it hits, with proportionate fixes.
tags:
    - architecture
tier: extended
---

# Scalability Review

Stress-test the design against growth before reality does: what breaks at
2× data, 2× code, 2× contributors?

## When To Use

- A feature succeeded and its usage/size is about to multiply.
- Before committing to a quarter of feature work on a creaky foundation.

## What to check

- **Data growth**: lists that load all rows and filter client-side; stores
  holding unbounded collections; render cost O(n) per keystroke. Find the
  first dataset size that breaks it, and whether pagination/virtualization
  exists before it.
- **Code growth**: module boundaries that new features can extend without
  touching shared files; single `constants.ts`/`types.ts` everyone appends to;
  components accreting props (`isLoading2`, `variantNew`).
- **Team growth**: conventions discoverable without asking (folder shapes,
  naming); shared files that cause merge conflicts (`routes.tsx`, `store.ts`);
  test runtime creeping toward "nobody runs it locally".
- **Runtime growth**: bundle size trend, route-level splitting present,
  cache strategy for the growing server data (`rules/frontend/nextjs-data-caching.md`).
- **Observability growth**: dashboards, alerts and log volume that stay
  usable at 2× traffic — a metrics setup that drowns in cardinality or
  pages nobody reads fails exactly when growth makes it matter.

## Report format

- For each wall: the trigger (what growth), the symptom (what users/devs
  see), the estimated breaking point, and the proportionate fix — explicitly
  marking what should NOT be built yet (YAGNI findings are findings too).

## Checkpoints

- Each identified wall is tied to a concrete growth scenario, not "might
  become complex".
- Fixes are proportionate — solve the 2× problem, not the 100× one.
- Observability capacity itself reviewed as a growth surface.

## Done-when

- The review names the first 2–3 walls with evidence and a smallest-viable
  fix for each, and the fixes that were deliberately deferred are recorded.
