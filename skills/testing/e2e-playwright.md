---
name: E2E Playwright
description: Write reliable end-to-end tests with Playwright for the few critical user journeys — resilient selectors, web-first assertions, retries, and CI friendliness.
tags:
  - testing
  - e2e
---

# E2E Playwright

Automate the critical user journeys end-to-end in a real browser, without flake.

## When To Use

- Covering a critical journey: authentication, primary purchase/checkout, core
  CRUD, or any flow whose regression you cannot afford.
- A flaky E2E suite is under review and needs hardening.

## Writing resilient tests

- **User-visible locators**: `getByRole`, `getByLabel`, `getByText`, `getByPlaceholder`.
  Avoid `page.locator('.css-hash')`, index-based selectors, and chained
  `nth()` unless no stable alternative exists.
- **Web-first assertions** that auto-retry: `await expect(...).toBeVisible()`,
  `.toHaveValue()`, `.toHaveAttribute()`. Prefer them over `page.waitForTimeout`
  (a fixed sleep is a flake guarantee).
- **Roles over cascades**: `getByRole('button', { name: 'Submit' })` stays green
  when markup reshuffles.

## Setup & isolation

- Use the project's fixtures/test users; seed deterministic state per test so
  order independence holds (no test depends on another's writes).
- Scope assertions to the page under test — avoid asserting global UI that
  multiple tests touch (high contention → flake).

## Async & networks

- Wait for the _state you need_, not "network idle": after a submit, assert the
  success toast/element appears rather than a network condition.
- Mock external/third-party integrations (`page.route`) only for non-critical
  calls; let the app's real backend exercise the journey where feasible.

## CI friendliness

- Retry only the flaky subset with `--retries`; keep the suite short and parallel.
- Capture `trace`/`video` on failure for debugging; fail fast on a config error.
- Triage any flake as a bug — never silence with `test.skip` or waits.

## Checkpoints

- No `setTimeout`/`waitForTimeout` for synchronization; selectors are
  role/label/text-based.
- Each test is order-independent and has stable test data.

## Done-when

- The journey passes locally and in CI; assertions are web-first, and a hydration
  or state regression in that journey fails the suite.
