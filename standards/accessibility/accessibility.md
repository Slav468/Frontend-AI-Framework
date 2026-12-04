# Accessibility Standard

Verifiable accessibility requirements for interfaces built with this framework.
Applies to every new or changed UI; violations block `before-pr` unless explicitly
waived with a reason.

## Scope

Covers the four WCAG 2.2 AA-aligned practice areas teams actually get wrong:
semantic structure, keyboard support, visible focus and forms.

## Requirements

1. **Semantic HTML first.** Use native elements (`button`, `a`, `input`, `select`,
   `nav`, `main`, `h1`–`h6`) instead of `div`+role where a native element exists.
   Landmarks: one `main`, header/footer/nav wrapped in the matching element.
2. **One `h1` per page**; heading levels descend without skipping.
3. **Focus is always visible.** Never remove `outline` without a replacement
   (`focus-visible` style ≥ 2:1 against the surrounding background, or ring).
4. **Full keyboard support.** Every interactive control is reachable by `Tab`,
   operates with `Enter`/`Space`/`Arrow`, and closes with `Escape` (menus, modals,
   dropdowns). Trap focus inside open modals and restore it on close.
5. **Labels and names.** Every form control has a visible `<label>` (or
   `aria-label` when the label is hidden) and an `aria-describedby` for help text.
   Error messages are linked to the field and announced.
6. **Contrast.** Body text ≥ 4.5:1, large text ≥ 3:1, UI components and
   graphics ≥ 3:1, against their background. Don't rely on color alone to convey
   meaning (add icons/pattern).
7. **Dynamic content is announced.** Use `aria-live` (`polite` for toasts/errors,
   `assertive` sparingly) and `role="status"` for async updates.
8. **Reduced motion.** Respect `prefers-reduced-motion` — disable or scale down
   non-essential animation.
9. **Touch targets ≥ 1.5×1.5rem** (24 CSS px; prefer 2.75×2.75rem = 44px), with
   sufficient spacing.

## Verification

- Keyboard-only pass over every new interaction (Tab order, visible focus,
  Escape/Arrow handling).
- Automated: axe DevTools / `@axe-core/playwright` in CI or in the a11y check;
  Lighthouse a11y score ≥ 95 with no automated violations.
- Manual spot-check with a screen reader (NVDA/VoiceOver) for complex widgets.

See also `rules/ui/accessibility.md`, `checklists/accessibility.md`, person
`accessibility-expert`.
