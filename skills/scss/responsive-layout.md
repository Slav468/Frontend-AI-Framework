---
name: Responsive Layout
description: Implement modern adaptive layouts using CSS container queries, fluid typography, CSS Grid and mobile-first breakpoints. Improves the canonical `responsive-layout` skill with concrete techniques.
tier: core
tags:
  - scss
---

# Responsive Layout

## Purpose

Implement layouts that adapt gracefully using modern CSS: container queries,
fluid type, Grid/Flexbox and mobile-first breakpoints — instead of piling up
fixed-width media queries.

## Techniques

### Mobile-first breakpoints

- Write base styles for mobile, then layer `@media (min-width: …)` upward.
- Empower breakpoint scale (e.g. 480 / 768 / 1024 / 1280 / 1536) from the project.
- Prefer logical units (`rem`, `clamp()`, `%`, `fr`, flex) over fixed `px` for
  layout-critical widths.

### Container queries

- Use `container-type: inline-size` on a wrapper; then `@container (min-width: …)`
  to adapt based on the component's container, not the viewport.
- Ideal for reusable cards/widgets that must adapt wherever they are placed.

### Fluid typography

- Use `clamp(min, preferred, max)` for headings so type scales smoothly:
  `font-size: clamp(1.25rem, 1rem + 1vw, 2rem);`
- Pair with `--fluid` tokens in design tokens for consistency.

### CSS Grid

- Use `grid-template-columns: repeat(auto-fit, minmax(min(100%, Npx), 1fr))` for
  auto-adaptive columns without JS.
- `auto-fill` keeps columns when few items; `auto-fit` collapses empty tracks.
- Use `grid-template-areas` for explicit page regions on large screens.

### Standard breakpoints vs container

- Prefer container queries for inner layout; reserve viewport `@media` for
  page/frame-level layout.

## Workflow

1. Inspect existing layout + breakpoints.
2. Choose technique: container query for in-place components, media query for frame,
   Grid auto-fit for repeating cards, Flexbox for one-dimensional rows.
3. Implement smallest change; rely on project design tokens/breakpoints.
4. Validate at mobile → desktop; check no horizontal scroll.

## Guardrails

- Respect `prefers-reduced-motion` and accessibility rules.
- Do not over-nest container queries; one container type per wrapper.
- **Variables with fallbacks**: when using `var()` for spacing, breakpoints,
  or fluid values, always include a fallback (`var(--space-md, 1rem)`).
