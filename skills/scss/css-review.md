---
name: Review CSS and SCSS
description: Gate style changes on tokens, specificity, responsive discipline, and variable safety before they merge.
tier: core
tags:
    - scss
category: styling
composes: [rules/*/styling.yml]
requires: [rules/*/css.yml]
anti-patterns:
    - Do NOT use literals duplicating tokens — repeated colors/spacing/radii must reference the token system
    - Do NOT exceed specificity budget of 3 — nesting deeper than 3 levels or using `!important` signals decay
    - Do NOT ignore responsive discipline — ad-hoc pixel media queries break the mobile-first system
    - Do NOT skip variable fallbacks — every `var()` must carry a fallback (`var(--x, <value>)`)
    - Do NOT leave orphaned styles — every changed rule must be scoped to its component hook
---

# Review CSS and SCSS

Gate style changes on design tokens, specificity, responsive discipline, and variable safety before
they merge.

## When To Use

- Reviewing CSS/SCSS changes before they merge to the main branch.
- Auditing a component's style for token compliance and specificity budget.
- Checking responsive discipline — no ad-hoc pixel media queries.
- Verifying that every `var()` has a fallback value.
- Confirming that changed styles are scoped to their component hook, not orphaned.

## When NOT To Use

- Designing or evolving the token scale — use `skills/scss/design-tokens.md`.
- General code quality — use `skills/quality/code-review.md`.
- General SCSS quality gate — use `skills/quality/scss-review.md`.
- Layout implementation (flex/grid) — use `skills/scss/flex-layout.md` and `skills/scss/grid-layout.md`.
- Naming methodology — use `skills/scss/naming-methodology.md`.

## Method

Follow `skills/CONTRACT.md`. Apply the checkpoints below inside each step:

1. **Inspect** the changed CSS/SCSS — compare against the token system, specificity budget, and
   responsive conventions.
2. **Check** every color, spacing, and radius value references a design token rather than a literal.
3. **Audit** nesting depth and `!important` usage against the specificity budget (max 3).
4. **Verify** responsive discipline — media queries follow the project's mobile-first breakpoints, not
   ad-hoc pixels.
5. **Confirm** every `var()` has a fallback and that changed styles are scoped to their component hook.

## Checkpoints

- [ ] All colors, spacing, and radii reference design tokens — no duplicated literals.
- [ ] Specificity stays within budget (max 3 levels of nesting, no `!important`).
- [ ] Responsive rules follow the project's mobile-first breakpoint system — no ad-hoc pixel media queries.
- [ ] Every `var()` includes a fallback value (`var(--x, <fallback>)`).
- [ ] Changed styles are scoped to their component hook — no orphaned or globally bleeding rules.
- [ ] No unused or dead CSS rules remain in the changed scope.

## Done-when

- All changed CSS/SCSS passes the token, specificity, responsive, and variable-fallback checks.
- No orphaned styles remain — every changed rule is scoped to its component.
- Findings are documented and critical/high issues are addressed before merge.

## See also

- `skills/scss/design-tokens.md` — defining and evolving the token scale.
- `skills/quality/scss-review.md` — quality gate for SCSS.
- `skills/scss/responsive-layout.md` — responsive discipline.
- `skills/scss/naming-methodology.md` — naming conventions.
- `skills/scss/modern-css.md` — modern CSS patterns and best practices.
