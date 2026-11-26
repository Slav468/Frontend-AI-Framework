---
name: Interaction States
description: Cover every interactive element's full state matrix — hover, focus-visible, active, disabled, loading, selected — deliberately per element, keyboard included.
tags:
  - ui
tier: extended
---

# Interaction States

An element with a hover style but no focus ring is broken for everyone who
doesn't use a mouse. The state matrix is small; missing cells are visible
bugs.

## When To Use

- Interactive elements (buttons, links, inputs, cards, rows) are built or
  restyled.

## The matrix per element

- **hover**: affordance change (not for touch-primary UIs — hover lies on
  tap).
- **focus-visible**: keyboard-focus indicator, always visible, from
  `snippets/scss/focus-ring.scss`; never `outline: none` without a
  replacement. Mouse users shouldn't see it (`focus-visible`, not `focus`).
- **active**: pressed feedback — the smallest "the click registered" cue.
- **disabled**: reduced-contrast but still perceivable, plus a reason where
  the user is stuck (tooltip/title/text) — a silent disabled button is a
  dead end. Disabled ≠ hide when the element explains the feature.
- **loading**: on async actions the control itself shows progress and
  blocks double-submit (`aria-busy`), keeping its width (no layout jump).
- **selected/current**: for toggles, tabs (`aria-selected`/`aria-current`),
  and list rows — a selected state distinguishable beyond color.

## Method

1. Write the matrix for the element before styling: which of the seven
   states exist, what each shows.
2. States compose: disabled+loading, selected+hover — define combinations
   that can co-occur.
3. Verify by keyboard tab-through and by forcing async (throttle network)
   to see loading states.

## Checkpoints

- Every interactive element has designed focus-visible and active states.
- Loading on async actions with double-submit guard; disabled explains or
  is paired with context.

## Done-when

- Tab-only traversal shows a visible focus state on every interactive
  element, and the matrix has no "undefined" cells in the built UI.
