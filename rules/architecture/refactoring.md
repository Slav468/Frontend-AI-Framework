# Refactoring Rules

How to safely improve existing code structure without changing behavior.

## Before Refactoring

- Confirm there's test coverage for the behavior you're about to touch; add tests first if there isn't.
- Keep refactors in their own commit/PR, separate from feature changes or bug fixes.

## During

- Refactor in small, verifiable steps — run tests/build after each step, not just at the end.
- Don't change public APIs/signatures as a side effect of an internal refactor unless that's the explicit goal.

## Scope Discipline

- Fix only what's in scope for the task; note other issues found along the way instead of fixing everything at once.
- If a refactor is large, propose the plan before starting so it can be reviewed.
