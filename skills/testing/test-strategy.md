---
name: Test Strategy
description: Decide what to test for a feature and in which layer — the right testing pyramid shape, coverage targets, and what not to test. Pair with
skills/testing/component-testing and e2e-playwright.
tier: core
tags:
  - testing
---

# Test Strategy

Choose a proportionate testing plan for a feature and keep it healthy over time.

## When To Use

- Starting a new feature and deciding what tests it needs before/while writing code.
- A feature has tests that are slow, brittle, or test the wrong layer.
- A review/PR comment challenges whether a test adds value.

## Decisions

1. **Place each behavior in the cheapest layer that catches its failures:**
    - Pure logic (validation, formatting, reducers, date math, permission checks) → **unit**.
    - Component behavior through user-visible output → **component/React Testing Library**.
    - Cross-module flows with the network layer real or at the boundary → **integration**.
    - The few critical end-to-end journeys → **E2E (Playwright)**.
2. **Test the contract, not the implementation.** Assert on behavior the user can
   observe (roles, accessible names, output, side effects), not on internal state,
   class names or function calls.
3. **Cover the states that matter**, not line count: happy path, boundary values,
   error, empty, loading. Every async UI needs loading/empty/error coverage.
4. **Don't test:** library internals (React, zod, TanStack Query), trivial getters,
   or snapshots of the whole tree that fail on every cosmetic change.
5. **Determinism is a hard rule**: no real clock, network or unseeded
   randomness — fake timers, MSW, seeded values. A test that flakes once is
   quarantined with an owner and a deadline, never "re-run to green":
   red turns into noise, and noise turns into ignored red.

## Checkpoints

- Each layer's coverage is intentional, not accidental (no giant "all in E2E" or
  "only unit + snapshot" mixes).
- A failing test isolates _where_ the bug is; a test that fails for unrelated
  reasons is a smell to fix immediately.
- Tests are fast enough to be routine (`npm test` under ~30 s; E2E under ~3 min).
- No test touches real time/network/randomness; flaky tests are fixed or
  deleted, not tolerated.

## Done-when

- A written test plan (even 3 bullets) states which layer covers what before
  implementation; the feature ships with those tests green.
