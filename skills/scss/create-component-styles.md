---
name: Create Component Styles
description: Perform a focused CSS/SCSS task while preserving maintainable selectors, responsive behavior and design tokens.
tags:
  - scss
---

# Create Component Styles

## Purpose

Perform a focused CSS/SCSS task while preserving maintainable selectors, responsive behavior and design tokens.

## When To Use

Use when the task specifically requires **create component styles**.

## Workflow

1. Inspect the relevant existing implementation.
2. Identify project conventions and applicable Rules and Standards.
3. Find reusable solutions before creating new code.
4. Define the smallest maintainable implementation.
5. Implement only the required changes.
6. Handle relevant states and edge cases.
7. Validate types, imports, exports and project checks.
8. Review the final diff for duplication, regressions and unnecessary complexity.

## Constraints

- Do not invent project conventions, APIs or dependencies.
- Do not rewrite unrelated code.
- Avoid `any` unless explicitly justified.
- Do not silently ignore failures.
- Prefer sound existing abstractions.

## Output

Report:

- changes made;
- important decisions;
- affected files;
- verification performed;
- remaining risks or assumptions.
