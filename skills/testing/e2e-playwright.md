---
name: E2E Playwright
description: Write reliable end-to-end tests with Playwright for the few critical user journeys — resilient selectors, web-first assertions, retries, and CI friendliness.
tags:
    - testing
    - e2e
tier: extended
---

# E2E Playwright

Automate the critical user journeys end-to-end in a real browser, without flake.
Scaffold each spec from `templates/testing/e2e-test.md`.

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

## Agent-driven browser verification

When an agent drives the browser to verify a change (not a committed test):

- **Reconnaissance-then-action**: navigate, wait for the network to settle
  (`wait_for_load_state('networkidle')` on dynamic apps), screenshot or
  inspect the rendered DOM, and derive selectors from what actually rendered —
  never act on assumed selectors. (Committed tests above assert user-visible
  state instead; this is the exploratory loop.)
- Static HTML can be read directly from the file; a running app needs the
  inspect → decide → act loop.
- Assert on outcomes users see (element visible, toast text, URL changed);
  capture console errors and fail on new ones; take screenshots as visual
  evidence and for self-critique.
- Manage the server lifecycle externally (dev server up, port known) and
  close the browser when done.

## Checkpoints

- No `setTimeout`/`waitForTimeout` for synchronization; selectors are
  role/label/text-based.
- Each test is order-independent and has stable test data.

## Done-when

- The journey passes locally and in CI; assertions are web-first, and a hydration
  or state regression in that journey fails the suite.
