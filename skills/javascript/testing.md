---
name: JavaScript Testing
description: Strategies for testing JavaScript — pyramid shape, behavior-named units, mocking only boundaries, isolation discipline, when snapshots help and when they hide bugs.
tier: extended
tags:
  - javascript
  - testing
---

# JavaScript Testing

Tests are executable specs: they pin behavior, not implementation. The senior
bar: few, fast, deterministic tests that fail for the right reason — and a
green run you are allowed to trust.

## When To Use

- Adding logic with branches/edge cases, or fixing a bug (regression test
  first).
- Reviewing a test suite that is flaky, slow, or mirrors implementation.

## Method

1. **Shape the pyramid to the risk**: mostly unit tests (fast, many), a layer
   of integration tests for wiring (API contracts, store + services), few E2E
   for critical user journeys only. Inverted pyramids (many E2E) are slow and
   flaky; zero integration coverage trusts wiring nobody tested
   (`skills/testing/test-strategy.md`).
2. **One behavior per test, named in domain language**: `it('returns zero for
   empty input')`, not `it('works')`. Arrange–Act–Assert with a single
   assertion theme; a failing name must localize the bug before the stack
   trace does. Test through the public surface; testing private helpers locks
   implementation.

3. **Mock boundaries, not logic**: mock network, clock, randomness, and
   platform APIs (`fetch`, `Date`, `localStorage`) — the things that make
   tests non-deterministic. Never mock the units under test or the deep
   internals they call; heavy stubbing of your own code tests the mock, not
   the logic (`skills/testing/mock-boundaries.md`). Prefer dependency
   injection over monkey-patching globals.
4. **Isolation as a rule**: every test independent — no order dependence, no
   shared mutable state, no "works only after the previous test". Reset mocks,
   timers and modules in `beforeEach`; use fresh module registries
   (`jest.resetModules`/`vi.resetModules`) when state is module-level. A suite
   that passes alone but fails together is a design finding, not a flake to
   retry.
5. **Snapshots sparingly, reviewed strictly**: legitimate for stable, wide
   markup (rendered component trees, generated configs); wrong for data
   transforms and volatile fields (IDs, dates) — normalize before snapshotting.
   Never `--update` snapshots to make CI green without reading the diff: that
   is how regressions get blessed.

## Checkpoints

- Test names describe behavior; failures localize the bug without reading the
  body.
- Only external boundaries mocked; no mock-of-own-code chains.
- Suite runs in random order / single-test isolation without failures.
- Snapshot diffs reviewed; updates intentional and explained.

## Done-when

- The suite is deterministic (repeat runs green), fast enough to run on every
  change, and covers the risky branches — with the bug-fix test proving the
  fix before the fix landed (red → green).
