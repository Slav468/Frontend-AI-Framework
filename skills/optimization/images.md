---
name: Skill: Optimize Images for Performance
description: Optimize Images for Performance — hands-on reference with concrete steps, evidence-first checks and a finish checklist.
---

# Skill: Optimize Images for Performance

## When to Use

- Images are a major performance cost on a page.

## Steps

- Serve correctly sized images per viewport (`srcset`/`next/image`) instead of one large image scaled down by CSS.
- Use modern formats (WebP/AVIF) with fallbacks where needed.
- Compress images before shipping; avoid uncompressed source files in production assets.
- Set explicit dimensions to avoid layout shift.

## Checklist Before Finishing

- Lighthouse image-related audits pass (properly sized, next-gen formats, no CLS from images).
