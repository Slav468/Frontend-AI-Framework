// Playwright spec for a critical journey — resilient, web-first, order-independent.
// See skills/testing/e2e-playwright.
import { test, expect } from '@playwright/test';

test('user can complete the primary checkout flow', async ({ page }) => {
    // Role/label-based locators that survive markup reshuffles.
    await page.getByRole('link', { name: 'Cart' }).click();

    // Web-first assertions auto-retry instead of sleeping.
    await expect(page.getByRole('heading', { name: 'Your cart' })).toBeVisible();

    await page.getByRole('button', { name: 'Checkout' }).click();
    await page.getByLabel('Email').fill('ada@example.com');

    // Wait for the state we need, not "network idle".
    await page.getByRole('button', { name: 'Place order' }).click();
    await expect(page.getByRole('alert')).toContainText('Order confirmed');
});
