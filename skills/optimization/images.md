---
name: Optimize Images for Performance
description: Deliver responsive modern-format images with reserved space
    and correct priority so pages load fast without layout shift.
tier: extended
tags:
    - optimization
---

# Optimize Images for Performance

Make images the fastest part of the page, not the heaviest: right size,
right format, reserved space, right load priority.

## Purpose

Cut image weight (usually the largest page cost) while eliminating
image-driven layout shift and slow LCP caused by oversized originals.

## When To Use

- Images dominate page weight or own the LCP element.
- Raster assets ship without responsive sizes or modern formats.

## Method

1. **Size per viewport** — `srcset` / `next/image` `sizes`, never one
   large file scaled down by CSS.
2. **Modern formats first** — AVIF, then WebP, then legacy fallback;
   negotiate automatically where the pipeline allows.
3. **Compress at build/CDN** — never ship camera or design-tool exports
   as production assets.
4. **Reserve space always** — explicit `width`/`height` or
   `aspect-ratio` on every image so layout never jumps.
5. **Prioritize correctly** — LCP image eager + `fetchpriority="high"`;
   everything below the fold `loading="lazy"`.
6. **Know your generators** — placeholder blur for photos (`blurDataURL`),
   explicit dimensions for everything else (illustrations, avatars in a
   grid): a fake blur on a logo smears, and a missing dimension on an
   asynchronously decoded image is a CLS the audit attributes elsewhere.

## Checkpoints

- No image ships larger than its largest display size.
- Every image has dimensions reserved before bytes arrive.
- Remote hosts allowlisted in `remotePatterns` where applicable.
- Placeholder strategy matches asset type; priority set per role, not
  blanket.

## Done-when

- Lighthouse image audits pass; LCP image eager, the rest lazy, zero
  image-driven CLS.
