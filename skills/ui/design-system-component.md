---
name: Design System Component
description: Build or evolve a design-system component — tokenized, variant-modeled, accessible, documented with do/don't — built to outlive the feature that requested
it.
tags:
  - ui
  - design-system
tier: extended
---

# Design System Component

A design-system component serves consumers you'll never meet. Its API must
be deliberate, its styling tokenized, and its accessibility baked in —
because every consumer inherits both its strengths and its bugs. Baseline
scaffolds: `templates/ui/card.md`, `templates/ui/button.md`,
`templates/ui/input.md`.

## When To Use

- A UI element is needed by 2+ features and should become a primitive.
- An existing primitive needs a variant or behavior change.

## Method

1. **Model the API before styling**: variants as unions (`variant`, `size`),
   composition slots (`children`, `icon`, `leading/trailing`), and semantic
   props (`loading`, `disabled`). Booleans that can be true together
   (`isPrimary` + `isLarge`) predict API rot — unions now or regret later.
2. **Tokens only**: colors/spacing/type/radius from the token scale
   (`scss/design-tokens`); a primitive with hard-coded values re-themes as
   a rewrite.
3. **Accessibility is the contract**: semantics (real `button`/`input`),
   keyboard behavior, focus management, ARIA per element type — copy the
   pattern from `ui/*` skills (dropdown, modal, tabs) rather than
   re-inventing. Test keyboard-only before shipping the API.
4. **States complete**: hover/focus/active/disabled/loading + the data
   states it will contain. A primitive without a focus ring ships
   inaccessible to every consumer at once — leverage cuts both ways.
5. **Document with usage, not adjectives**: props table, one do/don't pair,
   and when NOT to use it. The doc lives next to the component
   (`templates/ui/`), not in tribal memory.
6. **Change policy**: breaking the primitive's API or look requires
   checking consumers first (grep + visual pass) — a design-system change
   is a batch change to every screen.

## Checkpoints

- Union-based API; tokens only; a11y (keyboard + semantics) verified.
- States/variants complete; usage documented; consumers enumerated.

## Done-when

- Two real consumers use it without workarounds, keyboard-only pass is
  clean, and a theme/token switch re-renders it correctly with zero edits.
