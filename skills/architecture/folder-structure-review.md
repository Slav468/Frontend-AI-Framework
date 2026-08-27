---
name: Folder Structure Review
description: Perform a focused architecture task while preserving clear boundaries, dependency direction and maintainability.
tags:
  - architecture
---

# Folder Structure Review

## Purpose

Perform a focused architecture task while preserving clear boundaries, dependency direction and maintainability.

## When To Use

Use when the task specifically requires **folder structure review**.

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
