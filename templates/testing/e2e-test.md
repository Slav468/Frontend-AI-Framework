# E2E Test Template

```ts
test('critical user journey', async ({ page }) => {
    await page.goto('/');

    // interact as a real user

    await expect(page.getByRole('...')).toBeVisible();
});
```
