---
name: Accessibility Baseline
type: workflow
category: analysis
---

# Accessibility Baseline

## When to use

- A codebase has unknown a11y state and new work should not worsen it.
- Before a redesign or a large UI migration, to know what already breaks.

## Category specifics

- Walk the app with an automated scan (axe-core/Lighthouse) and a keyboard-only
  pass: Tab order, visible focus, no focus traps.
- Spot-check the high-frequency flows for the APG basics: labeled form fields,
  semantic structure, one `h1`, toasts in `aria-live`.
- Record what works deliberately vs. what works by accident (a `div` with
  click handler that "just happens" to be navigable).
- Rate severity per finding; a fixed routing/structural issue blocks UI work,
  a contrast nit does not.

## Done-when

- The baseline lists every reproducible barrier with severity and evidence,
  so future changes are judged "better than baseline" rather than "equal".
