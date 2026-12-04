---
name: Create Component Styles
description: Style a component inside the project's SCSS architecture — right layer, methodology-conformant selectors, tokens, states — per templates/scss/component.md.
tags:
  - scss
tier: extended
---

# Create Component Styles

Write styles that live in the right layer, follow one methodology, and use
the token scale — so the component survives theme changes and redesigns.

## When To Use

- A new component needs styles, or an unstyled/styled-elsewhere component
  moves into the design system's scope.

## Method

1. **Start from `templates/scss/component.md`.** One block per component,
   methodology-conformant naming (detect/ask/record per
   `scss/naming-methodology`), placed in the layer the architecture
   prescribes (`rules/styling/scss-architecture.md`) — not into globals.
2. **Tokens before values**: colors, spacing, radii, shadows, motion from
   the token scale (`rules/styling/design-tokens.md`); a raw `#hex`/`0.8125rem`
   is a one-off that breaks the next theme pass. New token → justified and
   registered, not invented inline. **Every `var()` must include a fallback**
   (`var(--color-text, #1a1a1a)`, `var(--space-md, 1rem)`) — the fallback is
   the safe default if the theme scope is missing.
3. **States first**: hover/focus-visible/active/disabled defined in the same
   block — focus always via `snippets/scss/focus-ring.scss`, never
   `outline: none` without a replacement.
4. **Selector hygiene**: flat specificity, no `!important`, no parent-page
   selectors leaking in; modifier classes over descendant overrides. No tag
   selectors (`p`, `a`) outside content-specific rules; no ID selectors;
   no inline combinations (`.content-box.wide-box`); media queries placed
   inside the selector block they modify.
5. **Responsive**: project breakpoints via `snippets/scss/media-query.scss`,
   mobile-first; container queries where the component lives in varying
   widths.
6. **Mixins/functions**: extract repeated patterns into mixins with default
   argument values; use dash notation for names; prefer `@function` for
   value computation; use `%` placeholder for extend-only styles.

## Checkpoints

- Correct layer + methodology; tokens everywhere; states including focus.
- No specificity escalation; no layout via magic numbers (explain any).
- All `var()` calls have appropriate fallbacks; SCSS token variables use `!default`.
- Selectors follow hygiene rules (no tag/ID, no inline combinations, media queries inside blocks).
- Mixins have default values, use dash notation; `@function` for computations.

## Done-when

- The component matches the design at all states and breakpoints, verified
  in the browser, and its styles live only in its own block.
- All `var()` calls have appropriate fallbacks.
