// A11y check on a Playwright page with @axe-core/playwright.
// Run in CI on key pages; assert no violations besides known/waived ones.
import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '@playwright/test';

test('no detectable accessibility violations', async ({ page }) => {
    await page.goto('/');

    const results = await new AxeBuilder({ page }).analyze();

    // Filter out rules the team has explicitly accepted (documented in axe config)
    // rather than globally disabling; keep the list minimal.
    const knownWaived = ['region']; // example waiver
    const blocked = results.violations.filter((v) => !knownWaived.includes(v.id));

    expect(blocked).toEqual([]);
});
