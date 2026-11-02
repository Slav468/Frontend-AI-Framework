---
name: Animations (performance)
description:
    Find and fix animation performance problems — compositor-only properties, layout thrashing, scroll-linked motion, blur cost, will-change discipline,
    reduced motion.
tags:
    - scss
tier: extended
---

# Animations (performance)

Smooth animation means the compositor does the work, not layout and paint.
The senior bar: 60fps on the actual target device, verified in the profiler —
not eyeballed once on a laptop.

## When To Use

- An animation/transition stutters, drops frames or janks on scroll.
- Reviewing CSS that animates layout properties or runs heavy filters.

## Method

1. **Compositor-only properties**: animate `transform` and `opacity` only —
   they run on the compositor thread without layout/paint. Animating
   `width`/`height`/`top`/`left`/`margin`/`padding`/`font-size` forces layout
    - paint every frame. Need a growing element? `scale`/`translate` +
      `transform-origin`, or animate a wrapper.
2. **No layout thrashing in JS-driven motion**: batch DOM reads before
   writes; never interleave read → write → read in a loop (each read forces a
   synchronous reflow). Cache measurements; do not call
   `getBoundingClientRect` inside a per-frame loop
   (`skills/javascript/dom-performance.md`).
3. **Scroll-linked motion without scroll handlers**: entrance reveals via
   `IntersectionObserver`; true scroll-linked progress via
   `animation-timeline`/`scroll-timeline` as progressive enhancement, with an
   IntersectionObserver fallback. Remaining `scroll`/`resize` listeners get
   `passive: true` and rAF/observer batching — a scroll listener that mutates
   layout each frame is the classic jank source.
4. **Blur and filters are GPU-expensive**: `filter: blur()` /
   `drop-shadow()` over large animating areas re-renders the subtree every
   frame. Prefer precomputed shadow images/`box-shadow`; restrict blur to
   small or static regions; never animate blur on a full-viewport layer.
5. **`will-change` as a hint, not a habit**: promote few, known-hot elements
   just before the animation; hundreds of promoted layers waste GPU memory
   and can make things slower. Remove after the animation ends.
6. **`prefers-reduced-motion` is mandatory**: gate cinematic motion behind
   `@media (prefers-reduced-motion: reduce)` with a reduced (not removed)
   experience — content must stay understandable with zero motion.

## Checkpoints

- Only `transform`/`opacity` animated; no layout properties in keyframes or
  transitions on the hot path.
- No scroll handler mutating layout per frame; reveals observer-driven.
- Blur/will-change usage justified and scoped; reduced-motion media query
  present.

## Done-when

- The rendering panel (FPS meter + paint flashing) during the animation
  shows green frames with no purple layout/paint storms, and the motion still
  matches the design intent (`skills/ui/frontend-design.md`) under
  `prefers-reduced-motion: reduce`.
