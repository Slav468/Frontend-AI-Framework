---
name: Test Review
description: Review tests for what actually protects the product — behavior coverage, resilient selectors, meaningful assertions, no false confidence from mocks.
tier: core
tags:
    - quality
    - testing
---

# Test Review

Judge tests by one criterion: **what regression would they catch?** A test
suite can be green and useless; find where it lies.

## When To Use

- Reviewing new/changed tests in a PR; auditing a suite that keeps passing
  while bugs reach production.

## What to check

- **Coverage vs confidence**: does each test map to a _user-visible
  behavior_? Tests asserting implementation details (internal state, mock
  call counts for everything) break on refactor and catch nothing. Missing
  coverage of error/empty/loading paths is a major finding — happy-path-only
  suites are the norm, and the norm is insufficient.
- **Assertions**: `expect(result).toBeDefined()`-style smoke assertions prove
  nothing; assert rendered output, side effects, or state transitions
  concretely. A test with no meaningful assertion is a finding.
- **Selectors**: query by role/label/text (user-visible semantics), not
  `data-testid` everywhere, never class names or nth-child. Fragile
  selectors = tests that fail for the wrong reason.
- **Mocking discipline**: mocks at network boundaries (MSW), not at every
  module seam — over-mocked tests verify the mock, not the code. Check
  mocked behavior matches reality (a wrong mock makes a green suite red in
  production). See `testing/mock-boundaries`.
- **Isolation & determinism**: no real timers/network/randomness without
  control; no cross-test state leakage (shared singletons, dirty DOM);
  `Math.random`/`Date.now` pinned. Flakiness is a blocker, not an annoyance.
- **Structure**: does the test name state the behavior
  ("shows error when submit fails")? Arrange–Act–Assert readable? One
  behavior per test?

## Report format

- `file:line` — severity — what regression escapes today — concrete fix
  (better assertion/selector/mock boundary or the missing test to add).

## Checkpoints

- Every test asserts observable behavior; error paths covered.
- Selectors user-facing; mocks limited to real boundaries and truthful.
- Suite deterministic; names state behaviors, not functions.

## Done-when

- Findings concrete with the escaped-bug scenario; the suite would actually
  fail if the behavior regressed.
