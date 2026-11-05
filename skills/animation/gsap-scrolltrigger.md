---
name: GSAP ScrollTrigger
description: ScrollTrigger best practices — kill and refresh, recalculation after image load, gsap.matchMedia() for prefers-reduced-motion, no ScrollTrigger inside scroll handlers.
tier: extended
tags:
  - animation
  - gsap
  - scrolltrigger
  - javascript
---

# GSAP ScrollTrigger

ScrollTrigger ties GSAP animations to scroll position. These rules ensure performant, accessible, leak-free scroll-linked animation.

## When To Use

- Scroll-linked animations (entrance on scroll, parallax, pinning).
- Any use of `ScrollTrigger.create()` or `gsap.to({ scrollTrigger: ... })`.
- Projects where GSAP and scroll behavior must coexist with `prefers-reduced-motion`.

## Rules

### 1. Always kill and refresh ScrollTriggers on teardown

ScrollTriggers attach listeners to `window` and `document`. They must be killed when a component unmounts or the page changes:

```javascript
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

gsap.context(() => {
  gsap.to('.box', {
    scrollTrigger: {
      trigger: '.box',
      start: 'top 80%',
      end: 'bottom 20%',
      scrub: true,
    },
  });
}).revert(); // kills ScrollTriggers and tweens created inside
```

### 2. Refresh after dynamic content loads

Images, fonts, and async content change page height and scroll positions. Always `ScrollTrigger.refresh()` after content that affects layout loads:

```javascript
// ✅ Refresh after images load
document.querySelectorAll('img').forEach((img) => {
  img.addEventListener('load', () => ScrollTrigger.refresh());
});

// ✅ Or refresh after route change / data fetch
await fetchData();
ScrollTrigger.refresh();
```

### 3. Use gsap.matchMedia() for prefers-reduced-motion

Wrap motion-heavy ScrollTriggers in `gsap.matchMedia()` so users who prefer reduced motion get static (non-animated) content:

```javascript
gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
  gsap.to('.box', {
    scrollTrigger: { trigger: '.box', start: 'top 80%', scrub: true },
    x: 100,
    duration: 1,
  });
});

// Outside matchMedia: static styles only, no animation
// (users with reduced motion get no scroll-linked animation)
```

### 4. Never put ScrollTrigger inside scroll event handlers

ScrollTrigger already listens to scroll internally. Nesting ScrollTrigger creation inside a `window.addEventListener('scroll', ...)` handler causes duplicate triggers, memory leaks, and jank:

```javascript
// ❌ NEVER — creates a new ScrollTrigger on every scroll event
window.addEventListener('scroll', () => {
  gsap.to('.box', { scrollTrigger: { trigger: '.box' }, x: 100 });
});

// ✅ Create once, outside any scroll handler
gsap.to('.box', {
  scrollTrigger: { trigger: '.box', start: 'top 80%', scrub: true },
  x: 100,
  duration: 1,
});
```

## Checkpoints

- Every `ScrollTrigger.create()` or `scrollTrigger` option is inside `gsap.context()` so it can be killed.
- `ScrollTrigger.refresh()` is called after images, fonts, or async content load.
- Motion-heavy ScrollTriggers are wrapped in `gsap.matchMedia('(prefers-reduced-motion: no-preference)')`.
- No `window.addEventListener('scroll', ...)` creates ScrollTriggers.
- `ScrollTrigger.getAll().forEach(t => t.kill())` or `ctx.revert()` is called on teardown.

## Done-when

- No orphan ScrollTriggers after component unmount.
- Scroll animations refresh after dynamic content loads.
- Users with `prefers-reduced-motion: reduce` see no scroll-linked animation.
- No scroll handler creates ScrollTriggers.
