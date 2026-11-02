---
name: Image Optimization
description: Optimizing images for frontend performance — proper formats, sizing, lazy loading, and delivery strategies. Reduces page weight and improves LCP (Largest Contentful Paint) without sacrificing visual quality.
tier: core
tags:
    - image
    - performance
    - optimization
    - assets
category: performance
composes: [rules/*/performance.yml]
requires: [rules/*/a11y.yml]
anti-patterns:
    - 'Do NOT use unoptimized high-resolution images on the web.'
    - 'Do NOT serve SVG as PNG or vice versa without conversion.'
    - 'Do NOT ignore responsive image requirements (srcset, sizes).'
---

# Image Optimization

## Overview

Optimize images for the web to reduce page weight, improve load times, and enhance Core Web Vitals (especially LCP).
This skill covers format selection, sizing, responsive images, and delivery strategies.

## When To Use

- Adding images to a new frontend project
- Auditing existing image implementation
- Improving page load performance
- Preparing assets for production deployment
- Fixing LCP issues in Core Web Vitals audits

## Image Formats

### Choose the right format

- **WebP** — General use. Modern, great compression, supports transparency. Not supported in older Safari versions.
- **AVIF** — High-quality needs. Best compression, modern. Very new, limited browser support.
- **JPEG** — Photos. Great compression for photos. No transparency support.
- **PNG** — Logos/transparency. Lossless, supports transparency. Larger file sizes than WebP/AVIF.
- **SVG** — Icons/vectors. Scalable, small for simple graphics. Not suitable for photos.

## Responsive Images

### Use srcset and sizes

```html
<img
    srcset="photo-320.webp 320w, photo-640.webp 640w, photo-1024.webp 1024w"
    sizes="(max-width: 799px) 100vw, (max-width: 1199px) 50vw, 33vw"
    src="photo-640.webp"
    alt="Description"
/>
```

### Use loading="lazy" for below-the-fold images

```html
<img
    src="image.webp"
    loading="lazy"
    alt="Description"
    width="800"
    height="600"
/>
```

## Checkpoints

- Images use modern formats (WebP/AVIF) with fallbacks
- Responsive images use srcset and sizes attributes
- Below-the-fold images use loading="lazy"
- Image dimensions are specified to prevent layout shift
- Alt text is provided for all images
- No unoptimized high-resolution images served on the web

## Done-when

- All images are optimized for web delivery
- Page LCP meets Core Web Vitals thresholds
- Responsive images work across breakpoints
- Accessibility: alt text provided for meaningful images
