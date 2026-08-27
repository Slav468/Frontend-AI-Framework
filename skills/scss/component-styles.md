---
name: Skill: Write Component Styles (SCSS)
description: Skill reference for: **Skill: Write Component Styles (SCSS)**.
---

# Skill: Write Component Styles (SCSS)

Skill reference for: **Skill: Write Component Styles (SCSS)**.

## When to Use

- Styling a new or existing component.

## Steps

- Create a partial scoped to the component (`_component-name.scss`) following `rules/styling/scss-architecture.md`.
- Use design tokens/variables for colors, spacing, and typography — never hard-coded raw values.
- Use `&` for state modifiers (`&:hover`, `&.is-active`, `&--variant`) instead of separate top-level rules.
- Keep selectors flat (max ~3 levels of nesting).

## Checklist Before Finishing

- No hard-coded values that duplicate an existing token.
- Nesting depth stays reasonable; no over-qualified selectors.
