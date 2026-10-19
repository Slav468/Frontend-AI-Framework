---
name: Review CSS and SCSS
description: Gate style changes on tokens, specificity, responsive
  discipline, and variable safety before they merge.
tags:
  - scss
---

# Review CSS and SCSS

Keep styles token-driven, low-specificity, and mobile-first — every
`var()` safe, every token overridable, zero dead code.

## Purpose

Stop hard-coded values and specificity wars: reviews enforce the token
system, shared breakpoints, and variable fallbacks on every style PR.

## When To Use

- A PR touches component styles, theme tokens, or shared partials.
- Visual drift or override chains signal token/specificity decay.

## Method

1. **Tokens over literals** — repeated colors/spacing/radii must
   reference tokens; two near-identical values mean a missing token.
2. **Specificity budget** — flag `!important`, nesting deeper than 3,
   and over-qualified selectors; prefer single-class hooks.
3. **Responsive discipline** — mobile-first, shared breakpoints only;
   no ad-hoc pixel media queries.
4. **Variable safety** — every `var(--x)` carries a fallback
   (`var(--x, <value>)`); token definitions use `!default` for theme
   overrides.
5. **Dead-code sweep** — remove styles the change orphaned; scope every
   rule to its component hook, never global selectors.
6. **Cascade, not collision** — style the component in the states that
   actually occur (hover, focus-visible, disabled, `[data-*]`): a
   specificity win in the default state that silently loses on `:hover`
   is a bug the screenshot review never catches.

## Checkpoints

- No literals duplicating tokens; no global-selector side effects.
- All `var()` calls have fallbacks; token vars use `!default`.
- Responsive behavior verified at shared breakpoints.
- Interactive states resolved at the same specificity as the base rule.

## Done-when

- All flags resolved or justified; styles merge token-clean, scoped,
  responsive, and fallback-safe.
