---
name: Test Review
type: workflow
category: review
---

# Test Review

## When to use

- Reviewing a test suite or a changeset's tests for quality and blind spots.

## Category specifics

- Tests should assert behavior users see (render → interact → assert), not
  implementation details — a test that breaks on any refactor guards nothing.
- Hunt for the classic gaps: empty-state/error-state coverage, a11y-role
  queries, mocked-away boundaries
  (`skills/testing/test-strategy.md`, `skills/quality/test-review.md`).
- Flag tests that can pass falsely: `waitForTimeout`, skipped suites,
  assertions on internals, or a test that only ever hit the happy path.
- Confirm the suite's failure actually fails (run it against a planted bug).

## Done-when

- The suite covers behaviors and failure states, tests fail when behavior
  breaks, and nothing is silenced with waits or skips.
