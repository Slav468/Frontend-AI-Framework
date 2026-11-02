---
name: Async Best Practices
description: Patterns for predictable, cancellable async code — AbortController scoping, throttling vs debouncing, parallel vs sequential execution, race-free state updates.
tier: core
tags:
    - javascript
---

# Async Best Practices

Async bugs are heathen: races, leaked listeners, and stale responses arrive
silently and reproduce late. Senior practice: own cancellation, batch the hot
path, and only go sequential when there is a real ordering constraint.

## When To Use

- Fetching on mount/unmount cycles, route changes or component teardown.
- Handlers for scroll/resize/inputs firing faster than work completes.
- Multiple independent requests run one-after-another without a reason.

## Method

1. **Cancellation owned by the teardown scope**: create the `AbortController`
   where the teardown lives (component, route, worker), pass `signal` to every
   fetch/subscription started in that scope, abort in one place. Treat
   `AbortError` as expected control flow — not an error to log
   (`skills/javascript/error-handling.md`).

```javascript
const controller = new AbortController();

fetch('/api/data', { signal: controller.signal })
    .then(handleResponse)
    .catch((error) => {
        if (error.name === 'AbortError') return; // expected cancellation
        throw error;
    });

// Teardown: controller.abort() — kills request + listeners wired to the signal
```

1. **Throttle vs debounce by signal shape, not habit**: throttle (once per
   interval) for continuous streams — scroll, mousemove, resize; debounce
   (quiet period) for discrete intent — search input, autosave. Live UI
   feedback belongs on `requestAnimationFrame` instead of either
   (`skills/javascript/dom-performance.md`). Verify with the performance panel:
   handler firing per event = wrong choice.
2. **Parallel by default, sequential by evidence**: `Promise.all` for
   independent requests (halves wall time on cold connections); sequential
   `await` only when there is a real ordering constraint — server rate limit,
   output of one call feeding the next, or non-idempotent writes. Use
   `Promise.allSettled` when partial failure is acceptable and must not abort
   siblings.

```javascript
// ✅ Parallel — independent resources
const [user, posts] = await Promise.all([fetchUser(id), fetchPosts(id)]);

// ❌ Sequential without a reason — doubles latency
const user = await fetchUser(id);
const posts = await fetchPosts(id);
```

1. **Race-free updates**: when a newer request can supersede an older one
   (search-as-you-type), either cancel the previous (abort) or ignore the
   stale result (sequence number / `AbortSignal.any`). Dropping responses by
   "last write wins" without either mechanism is a race.
2. **No floating promises**: every chain gets `.catch` or is awaited inside
   try/catch; top-level fire-and-forgets get an explicit `void` plus handler
   (`skills/javascript/error-handling.md`). Rejection without handler = silent
   production failure.

## Checkpoints

- Every request/subscription in a lifecycle scope wired to its scope's
  teardown; `AbortError` filtered from error reporting.
- Hot handlers throttled/debounced/rAF'd per signal shape; measured in the
  performance panel.
- Independent requests parallel; sequential only with a stated constraint.
- No floating promise chains; superseded responses cancelled or ignored.

## Done-when

- Rapid interactions produce no stale-render bugs or duplicate requests,
  teardown leaves no pending network work or listeners, and the profiler shows
  handler work batched instead of per-event.
