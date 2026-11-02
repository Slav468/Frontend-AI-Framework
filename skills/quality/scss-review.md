---
name: SCSS Review
description: Review style changes for cascade health — methodology conformance, specificity, token use, responsive consistency — before styles fossilize.
tier: core
tags:
    - quality
    - scss
---

# Scss Review

Style reviews fail late: cascade damage is invisible until unrelated pages
break. Check methodology, specificity and tokens in every styling diff.

## When To Use

- Reviewing any changeset touching `.scss`/`.css` or inline styles.

## What to check

- **Methodology conformance**: selectors follow the recorded naming
  methodology (`rules/styling/naming-methodology.md`) — BEM violations
  (elements outside blocks, `__el__el` chains, orphan modifiers), or
  utility/CSS-Modules mixing.
- **Specificity**: flat selectors, no `!important` (justified exceptions
  commented), no `#id` styling, no deep nesting (≤3 levels, `@use`-composed
  over nested overrides).
- **Tokens over values**: colors, spacing, radii, shadows from the token
  scale (`rules/styling/design-tokens.md`); raw hex/px values are findings —
  each is a future theme-breaker.
- **Variables with fallbacks**: every `var()` consumed in component styles
  must include a fallback (`var(--color-text, #1a1a1a)`); flag bare `var()`
  calls that break if the theme scope is missing. SCSS token variables must
  use `!default` so they are overridable.
- **Layer hygiene**: changes go in the right layer of the architecture
  (`rules/styling/scss-architecture.md`) — no component styles written into
  globals, no element defaults re-defined per component.
- **Responsive**: project breakpoints only (`snippets/scss/media-query.scss`),
  mobile-first, no one-off widths; dark/high-contrast handled via tokens if
  the project themes.
- **Dead & duplicate rules**: selectors matching nothing (check class usage
  in TSX), re-declared properties, near-identical blocks that belong in a
  placeholder/mixin.
- **Selectors hygiene**: no tag selectors (`p`, `a`) outside content-specific
  rules; no ID selectors; no inline combinations (`.content-box.wide-box`);
  media queries placed inside the selector block they modify.
- **Mixins/placeholders**: mixins have default argument values; prefer
  `@function` for value computation; use dash notation for names; `%`
  placeholder used for extend-only styles.

## Report format

- `file:line` — finding — the breakage it causes later (theme change, page
  X breaks) — the token/structure fix.

## Checkpoints

- Methodology + token conformance verified; specificity flat.
- New selectors' class names actually exist in markup (or are removed).
- All `var()` calls have appropriate fallbacks; SCSS token variables use `!default`.
- Selectors follow hygiene rules (no tag/ID, no inline combinations).
- Mixins have default values, use dash notation; `@function` for computations.

## Done-when

- The styling diff conforms to one methodology and the token scale, and any
  exception is justified in a comment at the site.
- All `var()` calls have appropriate fallbacks; SCSS token variables use `!default`.
