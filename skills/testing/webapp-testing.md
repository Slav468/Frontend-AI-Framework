---
name: Web App Testing
description: End-to-end and component-level testing of web apps with Playwright or similar — critical user flows, four data states, accessibility and browser cleanup. Use to validate real user behaviour, not implementation details.
tier: extended
tags:
  - testing
  - end-to-end
  - e2e
  - quality
category: testing
allowed-tools: [browser-use, cline]
composes: [rules/*/testing.yml]
requires: [rules/*/general.yml]
globs:
  - '**/*.{ts,tsx,test.ts,test.tsx,e2e.ts,e2e.tsx}'
alwaysApply: false
anti-patterns:
  - 'Do NOT assert on implementation details — assert on user-visible
     behaviour through roles, labels and text.'
  - 'Do NOT inspect dynamic pages before the network settles — flaky waits
     are the top source of red-but-fine suites.'
  - 'Do NOT leave browser instances or sessions open after the suite — leaked
     state breaks the next run.'
examples:
  - label: 'E2E checkout flow'
    input: 'User completes a purchase: cart → checkout → payment → confirmation'
    output: 'One Playwright test driving the full flow, asserting the
      confirmation page renders with the order details'
---

# Web App Testing

## Purpose

Validate a web application the way a user experiences it: critical flows
end-to-end, four data states per screen, accessibility on tested pages, and
a suite that cleans up after itself.

## When To Use

- Critical user flows need cross-browser end-to-end coverage
- Component-level DOM behaviour must be validated
- Accessibility and responsive breakpoints need automated checks
- Visual regressions need to be caught on key screens

## Method

1. **Pick the framework from the project, not from preference.** Playwright
   for multi-browser E2E; Cypress or WebdriverIO where the project already
   uses them.
2. **One test per critical flow.** Login, checkout, form submission, search —
   enumerate the flows users cannot live without and cover each end-to-end.
3. **Select like a user.** `role=`, `text=`, `label=`, `testid=` — structural
   CSS selectors break on every restyle.
4. **Wait for the network to settle** before acting on or asserting about
   dynamic pages.
5. **Cover all four data states** — loading, empty, error, success — per
   screen under test.
6. **Run accessibility checks** (axe-core or equivalent) on every tested page
   as part of the suite, not as a separate audit.
7. **Clean up deterministically.** Browsers closed, state reset, no sessions
   leaking between tests.

## Checkpoints

- [ ] Assertions target user-visible behaviour only
- [ ] Dynamic pages wait for network idle before inspection
- [ ] All four data states covered per tested screen
- [ ] Accessibility checks run in-suite on tested pages
- [ ] No leaked browsers, sessions or state between tests

## Done-when

- Critical flows pass end-to-end across at least two browsers
- Component tests validate DOM interactions
- The suite is quiet — same result on repeated runs — and completes within
  the project's time budget

## See also

- `skills/testing/e2e-playwright.md` — Playwright-specific guidance
- `skills/testing/component-testing.md` — component-level testing
- `skills/testing/a11y-testing.md` — accessibility testing depth
