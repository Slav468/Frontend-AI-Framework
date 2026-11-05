---
name: GSAP Core
description: GSAP animation fundamentals — gsap.context() scoping, registerPlugin, transform/autoAlpha animation, initial state vs content flash prevention.
tier: extended
tags:
  - animation
  - gsap
  - javascript
---

# GSAP Core

GSAP is the default animation library for performant, timeline-driven UI motion. These rules cover the core API every FAIF project using GSAP must follow.

## When To Use

- Any project that uses GSAP for UI animation (entrance, hover, scroll-linked, or complex sequencing).
- Projects migrating from CSS transitions/keyframes to GSAP for better performance and control.
- Any animation that needs `registerPlugin` (ScrollTrigger, Flip, MorphSVG, DrawSVG, etc.).

## Rules

### 1. Always scope with `gsap.context()`

Never call `gsap.to()`, `gsap.from()`, `gsap.fromTo()`, or `gsap.timeline()` at module scope without a context. Always scope animations to a DOM element so they can be cleanly reverted/killed on unmount:

```javascript
import { gsap } from 'gsap';

gsap.context(() => {
  // All gsap calls inside this callback are scoped to the returned context
  gsap.to('.box', { x: 100, duration: 0.5 });
}).revert(); // kills all animations and listeners created inside
```

In React/Vue/Svelte, call `gsap.context()` inside `useEffect`/`onMount` and call `.revert()` in cleanup:

```javascript
useEffect(() => {
  const ctx = gsap.context(() => {
    gsap.to('.box', { x: 100, duration: 0.5 });
  });
  return () => ctx.revert(); // cleanup on unmount
}, []);
```

### 2. Register plugins before use

Any GSAP plugin (ScrollTrigger, Flip, MorphSVG, DrawSVG, etc.) must be registered before the first animation that uses it:

```javascript
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
```

Register once at module load, not inside every effect.

### 3. Animate transform and autoAlpha only

Prefer `transform` (x, y, scale, rotate) and `autoAlpha` (combines opacity + visibility) for animated properties. They are compositor-only and do not trigger layout/paint:

```javascript
// ✅ Compositor-only, performant
gsap.to('.box', { x: 100, autoAlpha: 1, duration: 0.5 });

// ❌ Triggers layout on every frame — avoid
gsap.to('.box', { left: 100, opacity: 1, duration: 0.5 });
```

Never animate `top`, `left`, `width`, `height`, `margin`, or `padding` directly.

### 4. Set initial state before animation to prevent content flash

Elements should be in their initial (pre-animation) state in CSS/HTML before GSAP runs. Never let content flash in its default state and then snap to the animated start:

```css
/* ✅ Element starts hidden/positioned correctly */
.box {
  opacity: 0;
  visibility: hidden;
  transform: translateX(-100px);
}
```

```javascript
// ✅ Then GSAP animates into view
gsap.to('.box', { autoAlpha: 1, x: 0, duration: 0.5 });
```

### 5. Kill and revert on teardown

Always clean up GSAP instances when a component unmounts or a section is removed. Use `ctx.revert()` (preferred) or `gsap.killTweensOf()` / `ScrollTrigger.getAll().forEach(t => t.kill())`:

```javascript
// ✅ Revert entire context (recommended)
const ctx = gsap.context(() => { /* animations */ });
return () => ctx.revert();

// ✅ Or kill specific tweens
gsap.killTweensOf('.box');
```

## Checkpoints

- Every `gsap.to/from/fromTo/timeline` call is inside a `gsap.context()` block.
- All GSAP plugins are registered once via `gsap.registerPlugin()` before first use.
- Animated properties are limited to `transform` and `autoAlpha` (compositor-only).
- Elements have their initial state set in CSS before GSAP animates them — no content flash.
- Every animation context is reverted/killed on component unmount or section removal.

## Done-when

- No layout-thrashing animated properties (`top`, `left`, `width`, `height`, `margin`).
- No orphaned GSAP tweens after component unmount.
- No content flash on initial render — elements start in their animated-from state.
