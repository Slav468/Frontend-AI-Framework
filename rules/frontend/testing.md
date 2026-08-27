# Frontend Testing Rules

What and how to test frontend code.

## What to Test

- User-facing behavior (what renders, what happens on interaction), not implementation details (internal state names).
- Business logic (calculations, validators, reducers) with plain unit tests — fast and framework-independent.
- Critical user flows (checkout, auth) with integration/E2E tests.

## How

- Use Testing Library queries by role/text/label, not by CSS class or test-id, unless nothing else is stable.
- Mock network calls at the network boundary (MSW or similar), not by mocking internal functions.

## Discipline

- New logic-bearing code ships with tests in the same PR.
- A failing test is fixed or the underlying bug is fixed — never skipped/commented out to unblock a merge.
