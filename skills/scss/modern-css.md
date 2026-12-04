---
name: Modern CSS
description: Modern CSS capabilities done right — OKLCH color, anchor positioning, Popover API, scroll-driven animations, view transitions, subgrid, color-mix, :has() — with progressive enhancement and fallbacks.
tags:
  - scss
  - css
tier: extended
---

# Modern CSS

Modern CSS replaces a generation of JS libraries and pixel-hacks — if applied
with progressive enhancement and honest fallbacks. Feature-detect, layer, and
reference the classic path until the target browsers support the modern one.

## When To Use

- New layouts/colors/animation that would otherwise need a JS library or
  non-semantic markup (wrappers, hidden divs, inline styles).
- Evaluating whether a "modern CSS" feature is safe to adopt for the
  project's target browsers.

## Techniques

### OKLCH colors

- `oklch()` gives perceptually-uniform lightness — the same L value reads as
  the same visual lightness, which `hex`/`rgb` cannot guarantee.
- Preferred over HSL for theming: adjusting L while keeping hue/chroma yields
  predictable hover/shade steps (`color-mix` also works).
- Fallback: declare a `hex`/`rgb` value first, then the `oklch()` override:

```css
.button {
  background: #0066dd; /* fallback */
  background: oklch(50% 0.18 245); /* modern override */
}
```

### color-mix()

- Build derived colors from tokens instead of hand-picking per theme:
  `color-mix(in oklch, var(--color-primary, #0066dd) 80%, black)`.
- Replaces per-theme hover lists — one rule, every theme correct.

### Anchor positioning

- `position-anchor: --anchor` + `position-area`/`inset-area` position
  popovers/tooltips relative to their trigger without JS measurement.
- Progressive enhancement: baseline `position: fixed`/absolute nearest
  fallback; enhance with anchor only where supported.

```css
.tooltip {
  position: fixed; /* fallback */
  position: absolute; /* anchored fallback */
  position-anchor: --trigger;
  position-area: block-end span-all; /* anchored modern */
}
```

### Popover API

- `popover` attribute on the element + `popovertarget` on the trigger gives a
  top-layer popover with light-dismiss and focus behavior, no JS.
- Prefer `popover` for tooltips/context menus/light-dismiss overlays; keep
  `dialog` for modal dialogs (focus trap semantics).

```html
<button popovertarget="menu">Menu</button>
<div
  id="menu"
  popover
>
  <p>Content</p>
</div>
```

### Scroll-driven animations

- `animation-timeline: scroll()`/`view()` + `animation-range` animate with
  scroll position on the compositor — no scroll listeners.
- Respect `prefers-reduced-motion: reduce` — gate with `@media` like any
  animation (see `skills/scss/animations`).

```css
.progress {
  animation: grow linear both;
  animation-timeline: scroll(root);
}
```

### :has()

- Parent-responds-to-child styling without JS: `form:has(input:invalid)`.
- Use sparingly — it's a powerful selector; overuse makes rules hard to
  trace. Cap at one `:has()` per rule.

### Container queries

- `container-type: inline-size` + `@container` for component-level
  responsiveness (see `skills/scss/responsive-layout` for the full pattern).

### Subgrid

- `grid-template-columns: subgrid` (or `rows`) lets a nested grid inherit the
  parent's track sizing — card rows with aligned footers across variable
  content, form label/control columns aligned across sections.
- Fallback: plain nested grid with independent tracks — layout degrades to
  misaligned tracks, never broken content; feature-detect with
  `@supports (grid-template-columns: subgrid)`.

```css
.card {
  display: grid;
  grid-row: span 3; /* occupy the parent tracks the card aligns to */
  grid-template-rows: subgrid;
}
```

### View transitions

- Same-document: `document.startViewTransition(() => domUpdate())` +
  `::view-transition-old/new` animate route/tab/state changes on the
  compositor — replaces hand-rolled FLIP code for element morphs
  (`view-transition-name` on both snapshots).
- Keep names unique per snapshot and scope them — an accidentally shared name
  animates unrelated elements together.
- Fallback: the callback runs synchronously without animation — structure
  code so the DOM update is the same path with or without the API.
- Respect `prefers-reduced-motion: reduce` (disable transitions) like any
  animation (`skills/scss/animations`).

## Guardrails

- **Modern ≠ default**: each feature gets a working fallback until target
  browsers support it. Check `caniuse`/project browser matrix.
- **No "modern CSS only"**: don't block a page feel on one modern feature
  with no fallback path.
- Respect `prefers-reduced-motion` and accessibility rules for all animated
  and popover content, including view transitions.
- Component styles still consume semantic tokens with fallbacks
  (`var(--x, <fallback>)`) — modern CSS features do not bypass the token
  layer.

## Checkpoints

- Modern features progressive-enhanced with a working fallback.
- Token consumption with fallbacks intact.
- `prefers-reduced-motion` respected for scroll-driven/animated features.

## Done-when

- The modern CSS feature works in target browsers and degrades gracefully
  elsewhere, tokens stay the single source of visual truth, and no
  JS-library was added to replicate what CSS provides.
