# Responsive Design Rules

Baseline responsive/adaptive layout conventions.

## Approach

- Design mobile-first: base styles target small screens, use `min-width` media queries to enhance for larger ones.
- Use a small, consistent set of breakpoints defined once (as variables/tokens), not ad-hoc pixel values scattered around.

## Layout

- Prefer fluid layouts (Grid/Flexbox with `fr`/`%`/`minmax`) over fixed-width breakpoint-specific layouts where possible.
- Test text reflow and tap-target sizes at small viewports, not just visual layout.

## Images/Media

- Serve appropriately sized images per breakpoint (`srcset`/`sizes` or `next/image`).
