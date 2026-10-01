---
name: Design System Change
type: workflow
category: development
---

# Design System Change

## When to use

- Extending the shared system: a new primitive, a token addition, or a change
  to an existing component that many screens consume.

## Category specifics

- Add the value as a token first (primitive + semantic), then consume — never
  inline a one-off hex/px into a component
  (`rules/styling/design-tokens.md`, `skills/react/create-component.md`).
- Extend components rather than styling around them; check consumers of the
  changed primitive for breakage before merging.
- New shared components pass the full bar: a11y, responsiveness, theming
  (all themes/contrast), tokens only.

## Done-when

- The change is token-driven, existing consumers checked, a11y/responsive/
  theming verified, and the new component documented with a usage example.
