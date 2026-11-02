---
name: Create Dropdown
description: Build a select/combobox/menu that behaves — keyboard, focus, outside clicks, screen-reader semantics — instead of a div that opens a div.
tags:
    - react
    - a11y
tier: extended
---

# Create Dropdown

Dropdowns are where hand-rolled components go wrong: half the interactions
are invisible until a keyboard user or screen reader hits them. Build the
whole behavior or use a headless lib.

## When To Use

- A select, combobox, menu, or autocomplete is built that native `<select>`
  can't cover (rich options, async search, multi-select).

## Method

1. **Native first**: a styled `<select>` covers simple cases — use it unless
   there's a real reason. Custom dropdowns cost you: keyboard, a11y,
   positioning, scroll locking, mobile.
2. **Semantics from the APM (authoring practices patterns)**: trigger with
   `aria-expanded`/`aria-haspopup`, listbox with `aria-activedescendant` or
   roving `tabindex`, options as `option` with `aria-selected`. Screen-reader
   semantics are not optional polish.
3. **Keyboard is the contract**: Enter/Space open & select, arrows move
   (with typeahead), Escape closes and restores focus to the trigger, Tab
   closes (menu) or moves (combobox). Test without the mouse before shipping.
4. **Outside-click and focus-loss close**: pointer-down outside (not click —
   it fires after selection), and onBlur/`focusout` for keyboard users.
5. **Positioning**: portal + measured positioning (or a positioning lib)
   that flips near viewport edges; the dropdown clipped by a parent's
   `overflow: hidden` is the classic regression.
6. **Async options**: loading/empty/no-results states inside the menu, not
   a disabled trigger; debounce search (`snippets/react/use-debounce.ts`).
7. **Controlled value**: the dropdown is a controlled component —
   `value`/`onChange` owned by the form; multi-select selection order and
   removal (Backspace on the search field) behave the same in mouse and
   keyboard flows.

## Checkpoints

- Full keyboard map works; ARIA roles/attrs correct; focus restored on close.
- Outside-click, Escape, viewport-edge positioning, and empty/loading
  states verified in the browser.
- Trigger is disabled only while the menu itself shows the failure state.

## Done-when

- The dropdown is operable keyboard-only with a screen reader announcing
  options, and matches the layout at viewport edges.
