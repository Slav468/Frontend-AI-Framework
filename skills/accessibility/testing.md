---
name: Accessibility Testing
description: Verify accessibility mechanically (axe/Lighthouse) and manually (keyboard-only, screen reader, zoom) — one does not substitute for the other.
tier: core
tags:
  - accessibility
  - testing
---

# Accessibility Testing

Automated tools catch ~30–40% of barriers. The rest — focus traps, meaningless announcements, logical reading order — needs a human with a keyboard and a screen reader.

## When To Use

- Before merging any UI change.
- As part of the definition of done for accessibility tickets.

## Method

### 1. Automated layer (axe / Lighthouse)

- Run `axe-core` (see `snippets/testing/axe-playwright.ts`) on the rendered page — catches missing labels, contrast failures, duplicate IDs, landmark issues.
- Run Lighthouse accessibility audit for a broader scan.
- Automated results are findings, not proof of compliance: "axe passes" does not mean accessible.

### 2. Keyboard-only manual test

- Unplug the mouse. Tab through the entire flow.
- Verify: every interactive element reachable, focus visible, focus order matches visual order, no traps (custom modals close on `Esc`, focus returns on close).
- Verify skip link works and is the first focusable item.

### 3. Screen reader test

- Test with at least one screen reader: NVDA (Windows), VoiceOver (macOS/iOS), or TalkBack (Android).
- Verify: page title announces, landmarks announced, custom widgets announce role/state, dynamic updates announced via `aria-live`, alt text read for informative images.
- Verify error announcements use `role="alert"` and are not lost.

### 4. Zoom and contrast

- Zoom to 200% — no content loss, no horizontal scroll, no overlap.
- Verify contrast visually, not just with a tool (tools miss gradient backgrounds and text-over-image cases).

### 5. Reduce motion

- Enable `prefers-reduced-motion` in OS settings — animations pause or reduce, no vestibular triggers.

## Examples

### axe-playwright snippet

```ts
import { AxeBuilder } from '@axe-core/playwright';
import { test, expect } from '@playwright/test';

test('homepage meets WCAG', async ({ page }) => {
  await page.goto('/');
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});
```

### Screen reader announcement (assertive for errors)

```tsx
<div role="alert" aria-live="assertive" className="sr-only">
  {errorMessage}
</div>
```

## Checkpoints

- [ ] axe + Lighthouse run with zero violations on the changed route.
- [ ] Full keyboard-only pass completed end-to-end.
- [ ] Screen reader tested with at least one AT (NVDA / VoiceOver / TalkBack).
- [ ] Zoom to 200% verified; no content loss.
- [ ] `prefers-reduced-motion` respected.

## Done-when

- Automated and manual testing both pass, with findings severity-rated per `skills/quality/accessibility-review.md`.

## See also

- `skills/accessibility/implementation.md` — how to build accessible UI.
- `skills/quality/accessibility-review.md` — review findings and severity ratings.
