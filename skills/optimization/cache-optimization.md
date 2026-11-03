---
name: Cache Optimization
description: Make caching correct and deliberate — HTTP cache headers, CDN/static assets, app-level data caching and revalidation — balancing freshness against speed.
tags:
  - optimization
tier: extended
---

# Cache Optimization

Caching is correctness work: the fastest cache that serves stale data where
users need fresh is a bug, not an optimization.

## When To Use

- Slow data/content delivery, repeated identical requests, wrong cache
  headers, or stale-data complaints after updates.

## Layers (audit each deliberately)

- **Static assets**: hashed filenames + `Cache-Control: public, max-age=31536000, immutable`.
  Unhashed files must never be immutable. This is the highest-value cache
  and the most common misconfiguration.
- **HTML/documents**: short or no-cache (they reference hashed assets) —
  long-cached HTML + new deploy = broken chunk loads.
- **API/data**: choose per endpoint — `no-store` for personalized/fresh
  data, `s-maxage` + `stale-while-revalidate` for semi-static, CDN-level for
  public aggregates. Never cache personalized responses in shared caches.
- **App-level** (framework data cache): explicit revalidation after
  mutations (`revalidatePath`/`revalidateTag` or query invalidation keyed
  by the same key that fetched). Key mismatch between write and read is the
  classic stale-data bug.

## Correctness checklist

- Every mutation invalidates the data it changed — trace: which cache keys
  does this write affect? Invalidate all of them.
- Auth-aware data never hits a shared cache without `private`/`Vary:
  Cookie, Authorization`.

- Versioned assets: deploys don't serve old HTML referencing deleted chunks
  (keep previous assets during rollout).
- Fallback behavior: cache miss vs error are distinguishable to the user.

## Verification

- Network panel: second visit serves from cache (`memory`/`disk`/`304`) for
  the assets that should; fresh request after a mutation for data that must.
- Headers asserted in review: every endpoint states its caching intent —
  "default" is not an intent.

## Checkpoints

- Immutable static assets; documents not over-cached; per-endpoint intent.
- Mutations invalidate their keys; personalized data never shared-cached.
- Behavior verified with the network panel before/after.

## Done-when

- Cache headers/data-cache strategy stated per layer, stale-data paths
  invalidated correctly, and the speedup demonstrated in the network panel.
