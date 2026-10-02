---
name: Responsive Implementation
type: workflow
category: development
---

# Responsive Implementation

## When to use

- Building adaptively: layouts, media, type or interaction that must hold
  across viewports.

## Category specifics

- Mobile-first: base styles for small screens, `min-width` media queries to
  enhance upward; a small token-set of breakpoints, not scattered pixels
  (`skills/scss/responsive-layout.md`).
- Fluid systems over fixed breakpoints: Grid/Flexbox with `fr`/`%`/`minmax`,
  `clamp()` for fluid type, container queries where they fit.
- Images sized per breakpoint (`srcset`/`sizes`) with explicit dimensions to
  kill CLS; text reflows and tap targets hold at small widths.
- Verify at 320 / 768 / 1024 / 1440 — including overflow, touch targets
  (≥44px) and that nothing is hidden behind fixed or sticky chrome.

## Done-when

- The layout reflows correctly across the four test widths with no overflow,
  media is sized and stable (CLS-safe), and touch targets pass.
