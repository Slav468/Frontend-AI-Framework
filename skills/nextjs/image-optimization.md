---
name: Image Optimization
description: Serve images that cost what they should — next/image sizing, priority hints, correct formats, no layout shift — instead of raw <img> with vibes.
tags:
    - nextjs
    - optimization
tier: extended
---

# Image Optimization

Images are usually the page's heaviest bytes. Serve sized, well-formatted,
non-shifting images or the LCP report will name you.

## When To Use

- Images are added to any page, or Lighthouse flags LCP/CLS from media.

## Method

1. **`next/image` by default**: it sizes, formats (AVIF/WebP) and lazy-loads.
   Raw `<img>` needs an explicit reason (SVG icons, special art direction)
   and a comment saying it.
2. **Set `width`/`height` or `fill` + sized container** — the anti-CLS rule.
   Layout shift from images loading late is a preventable Core Web Vitals
   failure, and `sizes` mis-declared means the browser downloads 2–4× the
   needed bytes.
3. **`priority` for the LCP image only** (hero/above-fold): preloading
   everything is how you make everything slower. Everything below fold stays
   lazy — verify lazy actually triggers on scroll.
4. **Remote images configured**: `remotePatterns` in next.config for external
   hosts; unconfigured hosts throw at runtime, not build time — check in the
   running app.
5. **SVG discipline**: user-uploaded SVGs sanitized (script injection vector);
   decorative SVGs get `aria-hidden`, meaningful ones get accessible names.
6. **Cache and CDN**: immutable images served with long-lived caching and
   stable URLs — hashed assets or a CDN in front (`minimumCacheTTL` when
   using the default loader); a per-deploy URL change throws the cache away.

## Checkpoints

- Every image has explicit dimensions and correct `sizes`; no CLS from media.
- LCP image preloaded; others lazy; no full-resolution originals served to
  mobile (`rules/frontend/performance.md`).
- Image responses cacheable; remote hosts allowlisted in `remotePatterns`.

## Done-when

- The page's network tab shows appropriately sized images, LCP element is
  prioritized, and Lighthouse/DevTools shows no image-driven CLS.
