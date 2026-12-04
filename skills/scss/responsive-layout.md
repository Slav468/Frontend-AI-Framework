---
name: Responsive Layout
description:
  Modern adaptive layouts — container queries, fluid typography with clamp(), CSS Grid auto-fit, mobile-first breakpoint layering — instead of
  fixed-width media query piles.
tags:
  - scss
tier: extended
---

# Responsive Layout

Responsive means content adapts to available space, not to a list of device
pixels someone hardcoded. The senior bar: mobile-first, container-aware
components, and no horizontal scroll at any width.

## When To Use

- Building cards/widgets that must work in different containers or viewports.
- Reviewing layouts with growing media-query stacks or fixed pixel widths.

## Method

1. **Mobile-first breakpoint layering**: base styles target the narrowest
   viewport; layer `@media (min-width: …)` upward using the project's
   breakpoint scale in `rem` (e.g. 30 / 48 / 64 / 80 / 96 — `rules/styling/css.md`
   "All lengths in `rem`") — never invent scales. All lengths in `rem`
   (`%`/`fr`/flex where the reference is the container); hairlines are
   `0.0625rem`, not `1px`.
2. **Container queries for component-level adaptation**: mark the wrapper
   with `container-type: inline-size`, then adapt with
   `@container (min-width: …)` — the component responds to where it is placed
   (sidebar vs full page), not the viewport. One container type per wrapper;
   do not nest container queries. Viewport `@media` stays reserved for
   page/frame-level structure (header, navigation, section grids).

```scss
.card-wrapper {
  container-type: inline-size;
}

.card {
  display: grid;

  @container (min-width: 30rem) {
    grid-template-columns: 12rem 1fr;
  }
}
```

1. **Fluid typography with `clamp()`**: heading scale
   `clamp(min, preferred, max)` — e.g. `clamp(1.25rem, 1rem + 1vw, 2rem)` —
   so type interpolates instead of jumping at breakpoints. Wire the
   boundaries to `--fluid-*` design tokens for consistency across components
   (`skills/scss/design-tokens.md`).
2. **Grid auto-fit for repeating collections**:
   `grid-template-columns: repeat(auto-fit, minmax(min(100%, Npx), 1fr))`
   adapts columns with zero JS — `min(100%, …)` prevents overflow on the
   smallest widths. `auto-fit` collapses empty tracks (cards stretch);
   `auto-fill` keeps them (columns hold position). `grid-template-areas` for
   explicit page regions that rearrange at large screens. Flexbox for
   one-dimensional rows — do not reach for Grid when alignment is linear.
3. **Validate across the range, not two screenshots**: check narrowest
   supported width → widest, plus text-zoom (~200%): no horizontal scroll, no
   clipped content, no overlap. DevTools device emulation + real narrow
   viewport; container components tested inside both a narrow and wide
   container.

## Checkpoints

- Base styles mobile-first; breakpoint scale comes from the project.
- Reusable components use container queries; page frame uses media queries.
- Fluid sizes via `clamp()` + tokens; `var()` always has a fallback
  (`var(--space-md, 1rem)`).
- `prefers-reduced-motion` and a11y rules respected in any transition CSS.

## Done-when

- The page has no horizontal scroll from the narrowest width up, components
  reflow correctly inside differently-sized containers, and 200% zoom keeps
  content readable and operable.
