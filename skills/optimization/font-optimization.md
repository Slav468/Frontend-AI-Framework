---
name: Font Optimization
description: Ship webfonts without layout shift or blocked text — subset, preload what renders first, declare fallback metrics, avoid FOIT/FOUT surprises.
tags:
    - optimization
tier: extended
---

# Font Optimization

Fonts block text rendering and cause layout shift when fallbacks don't
match. Treat them as performance-critical assets with a metric strategy.

## When To Use

- Webfonts added or swapped, or LCP/CLS reports implicate text rendering.

## Method

1. **Self-host with the framework's loader**: `next/font` (or equivalent)
   subsets, self-hosts, and preloads automatically — no render-blocking
   third-party request. Manual `<link>` to Google Fonts is a finding.
2. **Preload only the fonts the first paint uses** (usually one or two
   weights); every other weight lazy or on-use. A 5-weight family all
   preloaded is the classic over-ship.
3. **Subset to the script actually used**: latin-only pages don't ship
   cyrillic+greek+latin-ext. `next/font` subsets; manual setups use
   `unicode-range` splits.
4. **Fallback metrics matter**: use `size-adjust`/`ascent-override` (or
   `fontaine`) so the fallback's metrics match — the fallback-swap that
   shifts layout by 20px is the CLS this skill kills.
5. **`font-display` deliberate**: `swap` for body text (fast text, brief
   FOUT), `optional` for non-critical display fonts (no shift, cached only).
   Know which you chose and why.
6. **Limit weights and italics per family**: each face is another preload
   or on-demand request — three weights cover most UIs; more belongs to
   a design-system review, not a feature branch.

## Checkpoints

- Fonts self-hosted, subset, first-paint fonts preloaded.
- Fallback metrics adjusted; measured CLS contribution ~0.
- Face count per family justified; no decorative over-ship.

## Done-when

- DevTools shows fonts loading without blocking text, and a cold-cache load
  has no font-driven layout shift (before/after numbers if changed).
