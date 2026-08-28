---
name: Create Component Styles
description: Style a component inside the project's SCSS architecture — right layer, methodology-conformant selectors, tokens, states — per templates/scss/component.scss.
tags:
  - scss
---

# Create Component Styles

Write styles that live in the right layer, follow one methodology, and use
the token scale — so the component survives theme changes and redesigns.

## When To Use

- A new component needs styles, or an unstyled/styled-elsewhere component
  moves into the design system's scope.

## Method

1. **Start from `templates/scss/component.scss`.** One block per component,
   methodology-conformant naming (detect/ask/record per
   `scss/naming-methodology`), placed in the layer the architecture
   prescribes (`rules/styling/scss-architecture.md`) — not into globals.
2. **Tokens before values**: colors, spacing, radii, shadows, motion from
   the token scale (`rules/styling/design-tokens.md`); a raw `#hex`/`13px`
   is a one-off that breaks the next theme pass. New token → justified and
   registered, not invented inline.
3. **States first**: hover/focus-visible/active/disabled defined in the same
   block — focus always via `snippets/scss/focus-ring.scss`, never
   `outline: none` without a replacement.
4. **Selector hygiene**: flat specificity, no `!important`, no parent-page
   selectors leaking in; modifier classes over descendant overrides.
5. **Responsive**: project breakpoints via `snippets/scss/media-query.scss`,
   mobile-first; container queries where the component lives in varying
   widths.

## Checkpoints

- Correct layer + methodology; tokens everywhere; states including focus.
- No specificity escalation; no layout via magic numbers (explain any).

## Done-when

- The component matches the design at all states and breakpoints, verified
  in the browser, and its styles live only in its own block.