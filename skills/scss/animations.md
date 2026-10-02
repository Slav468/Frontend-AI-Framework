---
name: Animations (performance)
description: Find and fix animation performance problems: layout thrashing, non-compositor properties, scroll-linked motion and blur filters. Extends the canonical
animations skill with performance techniques.
tags:
  - scss
---

# Animations (performance)

## Purpose

Keep animations smooth by causing work only on the compositor, avoiding layout
and paint thrash, and gutting expensive filters/scroll side effects.

## Performance techniques

### Prefer compositor-only properties

- Animate only `transform` and `opacity` — these can run on the compositor thread
  without layout/paint.
- Avoid animating `width`, `height`, `top/left`, `margin`, `padding`, `font-size`
  which force layout on every frame.

### Avoid layout thrashing

- Batch reads and writes; never interleave read → write → read in a loop
  (forces synchronous layout repeatedly).
- Cache element measurements; do not force reflow inside `requestAnimationFrame`
  hot loops.

### Scroll-linked motion

- Avoid heavy `scroll` listeners that change layout each frame.
- Prefer `IntersectionObserver` for entrance reveals; use `scroll-timeline` /
  `animation-timeline` (progressive enhancement) or a compositor-friendly approach.
- Throttle/debounce `resize`/`scroll` handlers; use `passive: true`.

### Blur / filters

- `filter: blur()` / `drop-shadow()` on large areas of animating elements is
  expensive — they run on the GPU and re-render the subtree.
- Use it sparingly; prefer `box-shadow`/precomputed images where possible, or keep
  blur to small/static regions.

### will-change / hinting

- Use `will-change: transform`/`opacity` sparingly on few elements (to promote to
  compositor) — overuse wastes memory.
- Avoid promoting hundreds of elements at once.

### reduced motion

- Gate cinematic animation behind `@media (prefers-reduced-motion: reduce)`.

## Steps

1. Reproduce the jank; profile in the browser (rendering/flame graph, FPS).
2. Identify which CSS properties are changing; replace layout/inherit-paint ones
   with `transform`/`opacity` equivalents.
3. Batch DOM reads/writes; throttle scroll listeners; simplify blur.
4. Verify improved frame times with the profiler.

## Guardrails

- Do not add JS animation libs unless needed; prefer compositor CSS.
- Keep effect within the vision (see `frontend-design`); perf is not an excuse to
  strip intentional design.
