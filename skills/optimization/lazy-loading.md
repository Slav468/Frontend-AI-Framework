---
name: Lazy Loading
description: Defer non-critical assets, components and data until needed — with triggers that match user intent and states that don't shift layout.
tags:
    - optimization
tier: extended
---

# Lazy Loading

Everything the user doesn't see or hasn't asked for yet shouldn't load now.
Defer it behind a trigger that matches intent, with a placeholder that holds
the layout.

## When To Use

- Below-fold sections, modals, tabs, maps, videos, or heavy data load up
  front regardless of use.

## Method

1. **Pick the trigger by intent**: viewport entry (IntersectionObserver,
   `rootMargin` ~200–400px) for below-fold content; interaction (open modal →
   import) for hidden UI; explicit action for rare tools. Eager-loading
   "just in case" and lazy-loading above-fold content are both wrong.
2. **Placeholder holds the space**: skeleton/aspect-ratio box matching final
   size — deferred content that shifts layout when arriving converts a perf
   win into a CLS loss.
3. **Images are lazy by default, eager when LCP**: `loading="lazy"` for
   below-fold; the LCP image stays eager + `priority`. Misplacing these two
   is the most common lazy-loading bug.
4. **Data deferred with intent**: tabs fetch on first activation (and cache
   for re-activation); prefetch on hover/visible when the next step is
   near-certain.
5. **Verify in the network tab**: deferred resources appear on trigger, not
   on load; nothing lazy loads during initial render.
6. **The waterfall trap**: deferring a dependency the critical path needs
   anyway (a modal's font, a widget's CSS chunk) adds a round trip to the
   moment of intent — measure trigger-to-visible, not just initial load.

## Checkpoints

- Each deferred item has an intent-based trigger and a layout-holding
  placeholder.
- LCP path not deferred; network tab confirms trigger-based loading.
- Trigger-to-visible latency measured; no added round trips on intent.

## Done-when

- Initial load is measurably lighter (bytes/requests recorded), and each
  lazy piece appears correctly with no layout shift on trigger.
