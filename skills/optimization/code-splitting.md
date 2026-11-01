---
name: Code Splitting
description: Split the bundle along real usage boundaries — route-level first, heavy widgets second, dynamic imports with designed loading states — not random React.lazy
sprinkles.
tier: extended
tags:
  - optimization
---

# Code Splitting

Ship only the code a view needs, at the boundaries the framework already
gives you — routes first, heavy leaves second.

## When To Use

- First-load JS is bloated while much of the app is unreachable from the
  landing route.
- A heavy, rarely-used piece (editor, chart lib, map) rides along on every
  page.

## Method

1. **Routes are free splitting**: framework routers split per route by
   default. If a single route is huge, split inside it, not across it.
2. **Heavy, conditionally-used modules get `next/dynamic`/`import()`**:
   modals, tab panels, below-fold widgets. Each dynamic import needs a
   designed loading state (skeleton matching layout) — a layout jump at
   chunk-load trades CLS for bytes.
3. **Split data-heavy constants**: locale files, big lookup tables,
   JSON datasets loaded on demand instead of bundled.
4. **Preload deliberately**: chunks the user will certainly hit next
   (`next/link` prefetches by default; custom `import()` on hover/idle).
   Don't prefetch everything — that's the bundle again, just later.
5. **Verify the split**: build output shows the chunk; the network tab shows
   it loading only on use. Splitting that never triggers is just indirection.
6. **Guard the chunk boundary**: a chunk fetched while offline or raced by
   route switching throws a dynamic-import error — handle it (retry, error
   state; `next/dynamic` fallback), and let the bundler fail a route build
   on a missing chunk rather than discovering it at runtime.

## Checkpoints

- Route-level splitting intact; heavy libs dynamically imported with
  loading states.
- No barrel-file imports defeating splitting (`rules/frontend/performance.md`).
- Failed chunk loads surface a designed state, never a blank screen.

## Done-when

- First-load JS of the audited route measurably dropped (numbers recorded),
  and each split chunk loads with a designed state when exercised.
