---
name: Accessibility Review
type: workflow
category: review
---

# Accessibility Review

## When to use

- Reviewing any changeset that renders UI, from a keyboard/screen-reader
  perspective.

## Category specifics

- Run the scan + the manual keyboard pass over the changed flows
  (`skills/quality/accessibility-review.md`): Tab order, visible focus,
  no traps, labels on fields, status in `aria-live`.
- Check the interface MUSTs the change touches: hit targets ≥24/44px, no
  `outline: none` without replacement, `prefers-reduced-motion`
  (`skills/ui/interface-guidelines.md`).
- Distinguish blocker (structural: unlabeled control, focus trap, keyboard
  impossible) from should-fix (contrast nit, prefers-reduced-motion gap).

## Done-when

- The changed flows pass scan + keyboard pass, blockers are fixed or routed,
  and no new barrier was introduced.
