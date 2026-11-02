---
name: Accessibility Testing
description: Automate and manually verify accessibility — axe as a baseline, plus keyboard navigation, focus management and screen-reader checks that axe cannot catch.
tags:
    - testing
    - a11y
---

# Accessibility Testing

Verify a11y beyond what automated tools catch. Automated scans catch ~30–40% of
issues; the rest needs role/semantics and keyboard/manual checks.

## When To Use

- Before shipping any UI change that touches forms, modals, navigation or
  interactive components.
- Auditing an existing screen for WCAG/A11y issues.

## Automated baseline (axe)

- Inject `@axe-core/playwright` (or `jest-axe` for unit-level) and assert no
  violations on key rendered states:

    ```js
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
    ```

- Run it on representative pages in CI (Lighthouse/axe step), not just during dev.

## What axe cannot check — do manually/with targeted queries

1. **Keyboard traversal**: every interactive element is reachable with `Tab`,
   operates with `Enter`/`Space`/`Arrow`, and focus lands in a sensible order.
2. **Focus management**: modals trap and restore focus; focus moves to new content
   (e.g. after navigation / opening a dialog); focus indicator is visible.
3. **Screen-reader announcements**: async updates use `aria-live`/`role=status`;
   errors are announced and linked to fields.
4. **Color-independent meaning**: no reliance on color alone; contrast verified.

## Write tests that encode these

- Assert keyboard reachability and visible focus for new interactive components.
- Assert `aria-invalid`/`role=alert` presence after a failed submit.
- Assert focus moves on modal open and returns on close.

## Checkpoints

- axe passes on the changed screen(s) in CI.
- Keyboard-only pass completed: tab order, focus visible, no focus traps/loss.
- Live regions/errors announced for async UX.

## Done-when

- Automated scan clean + a documented keyboard and screen-reader check passed on
  the changed component; no new contrast/focus/semantics regressions.
