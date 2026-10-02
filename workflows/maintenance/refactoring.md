---
name: Refactoring
type: workflow
category: maintenance
---

# Refactoring

## When to use

- Improving existing code structure without changing behavior, and the change
  is non-trivial enough to need discipline.

## Category specifics

- Confirm (or add) test coverage for the behavior in scope before touching it
  (`rules/architecture/refactoring.md`).
- Refactor in small, verifiable steps — run tests/build after each step, not
  once at the end. No behavior drift beyond the explicit goal.
- Keep public APIs stable unless the refactor's purpose is to change them;
  keep it in its own commit/PR, separate from features and fixes.
- Large refactors get a plan reviewed up front, not a big bang diff.

## Done-when

- Behavior is unchanged (tests prove it), the code is measurably simpler or
  more cohesive, and no unrelated code was touched.
