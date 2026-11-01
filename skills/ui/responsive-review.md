---
name: Responsive Review
description: Audit a page/feature across real viewports and input modes — overflow, reflow, touch targets, orientation, zoom — from a device matrix, not a resized desktop
window.
tags:
  - ui
tier: extended
---

# Responsive Review

Resizing a desktop window is not mobile testing. Review responsiveness as a
device-and-context matrix: narrow screens, touch input, zoom, orientation,
and bad content (the longest label in the system).

## When To Use

- A page/feature claims responsiveness and needs verification.
- Users report horizontal scroll, clipped UI, or tap misses on phones.

## What to check

- **Overflow**: no horizontal scroll at any supported width; test with the
  longest realistic content (long words, unbroken URLs, many-digit prices)
  — the overflow only shows with real data (`overflow-wrap`/`minmax(0,)`
  fixes).
- **Reflow order**: content reflows in sensible order (hierarchy kept),
  navigation reachable, nothing critical below the fold that belongs above.
- **Touch targets**: ≥44×44px with spacing; hover-only affordances have
  touch paths (hover menus, tooltips, drag-only interactions).
- **Breakpoint discipline**: shared breakpoint scale
  (`snippets/scss/media-query.scss`), mobile-first; fluid type/spacing
  where designed; container queries for component-in-variable-width.
- **Zoom & scaling**: 200% browser zoom / large font settings keep the
  layout functional (WCAG reflow at 320px equivalent); no fixed-px text
  that ignores user font size.
- **Orientation & keyboards**: landscape mobile, and on-screen keyboard
  pushing/covering the focused input (visual viewport, scroll-into-view).
- **Media behavior**: images/video sized to containers, no distorted
  aspect ratios, `object-fit` deliberate.

## Report format

- Viewport × issue — what breaks (screenshot/rect) — the CSS-level fix.
  Note which are content-dependent (only with long data) vs structural.

## Checkpoints

- Matrix covers narrow/wide, touch, zoom 200%, and long-content cases.
- No horizontal overflow anywhere in the matrix; targets sized.

## Done-when

- The full matrix is walked with findings fixed or ticketed, and the
  longest-content + 200%-zoom cases demonstrably hold.
