---
name: Design Tokens
description: Define and evolve the design token scale — colors, spacing, type, radii, motion — so values have one source of truth and themes stay swappable.
tier: extended
tags:
    - scss
    - design-system
category: design-system
composes: [rules/*/design-system.yml]
requires: [rules/*/styling.yml]
anti-patterns:
    - Do NOT name tokens by appearance — `color-blue-500` dies at rebrand; use role-based names like `color-action-primary`
    - Do NOT skip the scale — ad-hoc values break token coherence; use stepped scales for spacing, radii, and type
    - Do NOT register tokens in multiple places — the tokens file is the single source; components must read tokens only
    - Do NOT forget fallbacks — every `var()` must include a fallback for when the theme scope is missing
    - Do NOT consume raw values in component code — only semantic tokens are consumable; raw palette values must be excluded
---

# Design Tokens

Define and evolve the design token scale — colors, spacing, type, radii, motion — so values have
one source of truth and themes stay swappable.

## When To Use

- Establishing or evolving the design token system for a project.
- Introducing new colors, spacing steps, type scales, or motion values.
- Refactoring raw values into a coherent token hierarchy.
- Building theme-aware components that need swappable value sets.
- Auditing token usage for consistency across the codebase.

## When NOT To Use

- Reviewing CSS/SCSS changes for token compliance — use `skills/scss/css-review.md`.
- Component-level styling — use `skills/scss/css-review.md` or `skills/quality/scss-review.md`.
- Naming methodology for classes — use `skills/scss/naming-methodology.md`.
- Color contrast accessibility checks — use `skills/quality/accessibility-review.md`.
- Theme builder implementation — use `skills/scss/tailwind-theme-builder.md`.

## Method

Follow `skills/CONTRACT.md`. Apply the checkpoints below inside each step:

1. **Identify** the token categories needed — colors, spacing, typography, radii, motion.
2. **Establish** stepped scales for each category using role-based, not appearance-based, names.
3. **Register** every token in the single tokens file — no parallel definitions elsewhere.
4. **Provide** fallbacks for every `var()` so themes degrade gracefully when a scope is missing.
5. **Enforce** that component code only consumes semantic tokens, never raw palette values.

## Checkpoints

- [ ] Tokens are named by role, not appearance (e.g. `color-action-primary`, not `color-blue-500`).
- [ ] Stepped scales exist for spacing, radii, and typography — no ad-hoc values.
- [ ] The tokens file is the single source of truth — no token registered in multiple places.
- [ ] Every `var()` includes a fallback value for missing theme scope.
- [ ] Component code consumes only semantic tokens — raw palette values are excluded.
- [ ] Themes are swappable — the same component renders correctly under light/dark or brand variants.

## Done-when

- The design token scale is defined with role-based naming and stepped values.
- The tokens file is the single source of truth — no duplicate registrations.
- Every `var()` has a fallback and components only consume semantic tokens.
- Documentation describes the token hierarchy and theme-swapping approach.

## See also

- `skills/scss/css-review.md` — gating CSS/SCSS changes on token compliance.
- `skills/quality/accessibility-review.md` — color accessibility validation.
- `skills/scss/tailwind-theme-builder.md` — building theme systems.
- `skills/scss/theme-system.md` — theme architecture.
- `skills/scss/style-debug.md` — debugging style and token issues.
