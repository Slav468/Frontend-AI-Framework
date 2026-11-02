---
name: Web App Testing
description: Tests web applications — end-to-end testing, component testing, and UI verification. Uses Playwright, Cypress, or similar frameworks to validate
functionality and user experience.
tier: extended
source: anthropics/skills
license: source-available - verify
modified: 2026-10-31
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
  - 'Do NOT assert on implementation details — assert on user-visible behavior.'
  - 'Do NOT skip waiting for networkidle before inspecting dynamic pages.'
  - 'Do NOT leave browser instances open after tests finish.'
examples:
  - label: 'E2E checkout flow'
    input: 'User completes a purchase: add to cart → checkout → payment → confirmation'
    output: 'Playwright test that navigates the full flow and asserts the confirmation page'
---

# Web App Testing

## Purpose

Validate web application behavior end-to-end and at the component level using Playwright, Cypress, or similar tools. Covers critical user flows, accessibility, responsive
breakpoints, and visual regression.

## When To Use

- Validate web application functionality across browsers
- Perform end-to-end (E2E) testing of critical user flows
- Component-level unit testing with DOM manipulation
- Debug UI issues and capture visual regressions
- Ensure accessibility compliance in user interfaces
- Responsive design verification at multiple breakpoints

## Method

1. **Choose the framework** based on the project setup: Playwright (preferred for multi-browser E2E), Cypress, or WebdriverIO.
2. **Identify critical user flows** — login, checkout, form submission, search — and write one test per flow.
3. **Use user-visible selectors**: `role=`, `text=`, `label=`, `testid=` — avoid brittle CSS class or structure selectors.
4. **Wait for networkidle** before inspecting or acting on dynamic pages.
5. **Test all four data states**: loading, empty, error, success.
6. **Run accessibility checks** (axe-core or equivalent) on every page under test.
7. **Clean up**: close browsers, reset state between tests, no leaked sessions.

```tsx
// Example: Playwright E2E test for a login flow
import { test, expect } from '@playwright/test';

test('user can log in and see dashboard', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[name="email"]', 'user@example.com');
    await page.fill('input[name="password"]', 'password123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL('/dashboard');
    await expect(page.getByRole('heading', { name: /dashboard/i })).toBeVisible();
});
```

## Checkpoints

- Tests assert user-visible behavior, not implementation details
- Dynamic pages wait for `networkidle` before inspection/action
- All four data states covered (loading, empty, error, success)
- Accessibility checks (axe-core) included on tested pages
- Browsers closed after tests; no leaked sessions
- No `any` types in TypeScript examples

## Done-when

- Critical user flows have passing E2E tests
- Component tests validate DOM interactions
- Accessibility requirements met
- Tests run across at least 2 browsers
- Test suite completes in acceptable time (< 5s typical for unit, < 30s for E2E)
- No `any` types in TypeScript examples

## See also

- `skills/testing/e2e-playwright.md` — Playwright-specific E2E guidance
- `skills/testing/component-testing.md` — Component-level testing
- `skills/accessibility/testing.md` — Accessibility testing
- `skills/testing/test-strategy.md` — Overall test strategy
