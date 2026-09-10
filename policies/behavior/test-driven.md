---
name: Test-Driven Policy
description: Where the project has a testing setup, write tests first for new behavior with clear inputs/outputs (red -> green -> refactor); never invent a test runner the project does not have.
tier: core
tags:
  - behavior
  - testing
---

# Test-Driven Behavior Policy

Where testing is part of the project, write tests first for new behavior, not as
an afterthought — but only where it adds value and matches the project's testing
setup.

## Rules

1. **Respect the project's testing reality.** If the repo has a test setup
   (Vitest/Jest/Testing Library/Playwright), use it. If it does not, do not invent
   one without confirming; say so.

2. **Test-first where it helps.** For new logic with clear behavior (pure
   functions, hooks, services), write the failing test, then the implementation
   (red → green), then refactor.

3. **Cover behavior, not internals.** Test outcomes and contracts — not private
   implementation. Prefer Testing Library (user-observable) over shallow internals.

4. **Regression first.** When fixing a bug, add a test that fails before the fix
   and passes after it (when coverage is appropriate and feasible).

5. **No test-slop.** Avoid tautological or flaky tests; keep the suite fast and
   meaningful. Only add tests where they preserve real behavior.

6. **Never create test files the project policy forbids** without explicit
   approval.

## Application

- Complements `/review-code` and `/debug` (regression coverage step).
- Follows the project's `testing` standards; adapt to the actual runner.
- If unsure whether tests are wanted, ask via `/clarify-task`.
