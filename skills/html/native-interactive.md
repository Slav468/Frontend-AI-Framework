---
name: Native Interactive Elements
description: Replace ARIA-div widgets with native HTML interactive elements — dialog, details, datalist, popover — getting keyboard, focus and semantics for free.
tags:
    - html
    - accessibility
tier: core
---

# Native Interactive Elements

Most "custom widgets" have a native element that already solves keyboard,
focus and screen-reader behavior. Rebuilding it in JS+ARIA is a liability.

## When To Use

- A modal, accordion, tooltip, combobox, tab-like switcher or menu is needed.
- Reviewing an ARIA-heavy custom widget that could be native.

## Decision table (native first)

- **Modal / drawer** → `<dialog>` + `showModal()`: focus trap, Esc, backdrop
  and top-layer for free. Close via `close()`; return focus manually if the
  flow requires it.
- **Disclosure / accordion / FAQ** → `<details>`/`<summary>` (name attr
  groups them for exclusive open). Animate content via `interpolate-size`
  / grid-rows trick, not display toggles that break animation.
- **Combobox / autocomplete input** → `<datalist>` for the simple case;
  full ARIA combobox pattern only when list content is dynamic server-side.
- **Tooltips / click-popovers** → `popover` attribute + `popovertarget`
  (top-layer, light dismiss, no JS for the basic case).
- **Copy-to-clipboard button** → `<button>` + Clipboard API with fallback.
- **Tabs** → no native primitive: use ARIA tabs pattern _or_ reconsider
  whether `details`/links serve; don't fake it with buttons + hidden divs.

## Rules

- `<a href>` for navigation, `<button>` for actions — never swapped.
- Custom widgets that remain (rare) must follow the full ARIA pattern:
  role, keyboard map, focus management — all three (see
  `skills/ui/accessibility-audit`).
- Progressive enhancement: content in `<details>`, form still submits, and
  dialogs work before JS loads.

## Checkpoints

- Natives chosen where they exist; ARIA only with a documented reason.
- Keyboard map works without custom JS for native elements.
- Animations don't rely on display:none toggles that break them.

## Done-when

- Interactive elements are native where possible, custom widgets follow
  their full ARIA pattern, and the keyboard walkthrough passes.
