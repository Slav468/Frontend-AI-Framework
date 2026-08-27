---
name: Design System Component
description: Perform a focused UI implementation or review task with accessibility, responsiveness and design consistency.
tags:
  - ui
---

# Design System Component

## Purpose

Perform a focused UI implementation or review task with accessibility, responsiveness and design consistency.

## When To Use

Use when the task specifically requires **design system component**.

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
