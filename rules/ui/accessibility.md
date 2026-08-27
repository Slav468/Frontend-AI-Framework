# Accessibility (a11y) Rules

Baseline accessibility requirements for all UI work — not optional polish.

## Semantics

- Use semantic HTML elements (`button`, `nav`, `header`, `main`) instead of `div`/`span` with click handlers.
- Every image has meaningful `alt` text (or `alt=""` if purely decorative).
- Form inputs always have an associated, visible or programmatically linked `label`.

## Keyboard & Focus

- Everything interactive must be reachable and operable via keyboard alone.
- Visible focus indicators are never removed (`outline: none` without a replacement is not allowed).
- Manage focus explicitly for modals/dialogs (trap focus, return focus on close).

## ARIA

- Prefer native semantics over ARIA; only add ARIA attributes when native HTML can't express the state.
- Don't add ARIA roles that contradict the actual element behavior.

## Color & Contrast

- Text meets WCAG AA contrast ratios (4.5:1 normal text, 3:1 large text) against its background.
- Never convey information (errors, status) through color alone — pair with text or an icon.
