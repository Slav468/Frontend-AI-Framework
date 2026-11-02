---
name: Dom Performance
description: Keep DOM work cheap — event delegation, rAF batching, no layout thrashing, observers over polling — verified in the performance panel.
tier: core
tags:
    - javascript
    - optimization
---

# Dom Performance

The DOM is the expensive boundary. Senior practice: touch it less, batch
what you must, observe instead of poll.

## When To Use

- Scroll/resize/typing handlers cause jank; long lists lag; frequent
  reflows; "page freezes on interaction".

## Method

1. **Event delegation**: one listener on a stable ancestor
   (`container.addEventListener('click', e => e.target.closest('.item'))`)
   instead of per-item listeners — mandatory for dynamic lists; less
   memory, no detach churn.
2. **Throttle the hot path**: scroll/resize/mousemove handlers defer work
   to `requestAnimationFrame` (or `IntersectionObserver` instead of scroll
   math for visibility; `ResizeObserver` instead of resize polling).
   Inputs: debounce for search, rAF for live UI feedback.
3. **No layout thrashing**: never interleave reads (`offsetHeight`,
   `getBoundingClientRect`) with writes in a loop — batch all reads, then
   all writes; or use `ResizeObserver`. Measure in the performance panel:
   purple (layout) blocks on the interaction = thrashing.
4. **Cheap DOM updates**: build once with fragment/`cloneNode` and insert;
   update via targeted text/property changes rather than innerHTML resets;
   virtualize lists past ~hundreds of rows.
5. **Detachment hygiene**: remove listeners on teardown; `AbortController`
   per component scope (`signal`) aborts listeners+fetches in one call.
6. **Measure the React boundary too**: DOM cost often enters via
   re-render — before micro-optimizing listeners, check the profiler for
   unnecessary component work driving the DOM updates; batching a bad
   render loop still renders too often.

## Checkpoints

- Delegation for dynamic lists; no per-row listener leaks.
- Scroll/resize paths rAF/observer-driven; input handlers debounced.
- Performance panel shows no long-task/layout blocks from handlers.
- Profiler confirms DOM work isn't driven by avoidable re-renders.

## Done-when

- The hot interaction is smooth in the profiler, listeners don't leak on
  teardown, and the change is measured (frames, task duration).
