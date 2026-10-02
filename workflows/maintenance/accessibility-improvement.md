---
name: Accessibility Improvement
type: workflow
category: maintenance
---

# Accessibility Improvement

## When to use

- Fixing known a11y barriers from a baseline (`workflows/analysis/accessibility-baseline.md`)
  or closing gaps found in review.

## Category specifics

- Fix structural issues first (semantics, focus, labels) — they unblock the
  most users; contrast nits last.
- Prefer native HTML over ARIA patches: a `<button>` for a button, a `<label>`
  for a field, not `role` + keyboard handling by hand.
- Verify with the pairing of automated scan + a manual keyboard pass of the
  affected flow, not just one.
- Don't regress the adjacent interactive elements while fixing (re-check the
  whole flow).

## Done-when

- The targeted barriers are gone, proven by scan + keyboard pass, and the
  app state is no worse than the baseline elsewhere.
