---
name: Resource Optimization
description: Reduce payload and render-blocking cost — modern image formats, font loading strategy, CSS/JS delivery, third-party scripts — measured before and after.
tier: extended
tags:
    - performance
---

# Resource Optimization

Payload and render-blocking resources are the dominant LCP and CLS causes. Fix what the measurement showed, not what you assume.

## When To Use

- LCP or CLS failing; large images, render-blocking fonts/CSS/JS, or heavy third-party scripts implicated.
- First-load JS budget exceeded.

## Method

### Images

- **Correct format:** WebP or AVIF with JPEG/PNG fallback. Serve via the framework's image component (`next/image` style) which handles this automatically.
- **Correct dimensions:** Always set explicit `width`/`height` or `aspect-ratio` so the browser reserves space — prevents CLS.
- **Responsive sizes:** `srcset` / `sizes` so the viewport gets an appropriately sized image, not one scaled down by CSS.
- **Lazy-load below-fold:** `loading="lazy"` on offscreen images; `loading="eager"` only for the LCP hero image.
- **No animated GIFs:** Replace with video (`<video>`) for faster loads.

### Fonts

- **Self-host:** `next/font` (or equivalent) subsets, self-hosts, and preloads automatically. Manual `<link>` to Google Fonts is a render-blocking third-party request — a
  finding.
- **Preload first-paint fonts only:** usually one or two weights. Preloading a 5-weight family is the classic over-ship.
- **Subset to used script:** latin-only pages don't ship Cyrillic+Greek+Latin-ext. `next/font` subsets; manual setups use `unicode-range` splits.
- **Fallback metrics:** `size-adjust`/`ascent-override` so fallback metrics match the web font — prevents layout shift on swap.
- **`font-display` deliberate:** `swap` for body text (fast text, brief FOUT); `optional` for non-critical display fonts (no shift, cached only).

### CSS

- **Critical CSS inlined:** above-the-fold styles in `<head>`; rest deferred.
- **Remove unused CSS:** coverage panel in DevTools to find dead rules; purge unused utility classes.
- **Style calculation scope:** keep selector complexity low; avoid layout-thrashing properties in animations (use `transform`/`opacity` only).

### JavaScript

- **Code-split at route boundaries first:** framework routers split per route by default. Split heavy widgets (charts, maps, editors) with `next/dynamic`/`import()`.
- **Remove unused code:** tree-shake; no barrel-file imports that defeat splitting.
- **Minify and compress:** gzip/brotli on (check response headers); production builds only (dev builds lie about size).
- **Long tasks:** break synchronous work >50ms with `scheduler.yield()` or move to transitions.

### Third-party scripts

- **Identify slow third parties:** network tab waterfall; tags, analytics, embeds, widgets.
- **Defer or facade:** load non-critical third-parties after first paint; use facades (click-to-load) for YouTube/maps embeds.
- **Resource hints:** `preload` critical assets, `prefetch` likely-next-navigation, `dns-prefetch`/`preconnect` to third-party domains early.
- **Don't fight the preload scanner:** avoid late-discovered resources (e.g., fonts in CSS `@import` instead of `<link rel=preload>`).

## Checkpoints

- [ ] Images: modern format + explicit dimensions + lazy-load below fold.
- [ ] Fonts: self-hosted, subset, first-paint preloaded, fallback metrics matched.
- [ ] CSS: critical inlined, unused removed, animations transform/opacity only.
- [ ] JS: route-level split, long tasks chunked, third-parties deferred/facaded.
- [ ] Before/after numbers recorded for each change.

## Done-when

- LCP and CLS improved with measured before/after deltas; no new long tasks introduced.

## See also

- `skills/optimization/images.md` — hands-on image steps.
- `skills/optimization/font-optimization.md` — hands-on font steps.
- `skills/optimization/code-splitting.md` — hands-on JS split steps.
- `skills/optimization/network-optimization.md` — network waterfall and caching.
