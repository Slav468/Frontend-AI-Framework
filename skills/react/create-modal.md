---
name: Create Modal
description: Build a dialog with correct focus management, stacking, scroll-lock and dismissal rules — the a11y and z-index traps solved once, per templates/react/modal.md.
tags:
  - react
  - a11y
tier: extended
---

# Create Modal

A modal steals focus and traps it, blocks scroll, and stacks above
everything. Every one of those is a chance to break. Use the project's
dialog primitive; if building one, get the lifecycle right.

## When To Use

- A dialog/sheet/drawer is needed and the project has no primitive yet.
- The existing modal misbehaves (focus leaks, scroll bleeds, Esc closes data).

## Method

1. **Start from `templates/react/modal.md`** (`snippets/modal.tsx`): portal
   to body, `role="dialog"` + `aria-modal`, accessible name from the title.
2. **Focus lifecycle**: focus moves into the dialog on open (first
   focusable, or the dialog itself), tabs are trapped inside, focus returns
   to the trigger on close. A modal that drops focus on the body is a
   screen-reader blackout.
3. **Dismissal rules**: Esc and backdrop click close non-critical dialogs —
   but a form with unsaved data must confirm, not vaporize the user's work.
   Decide per-dialog; don't make destructive flows Esc-dismissable.
4. **Scroll lock without layout shift**: lock body scroll and compensate the
   scrollbar width; nested/stacked modals count locks (opening modal B
   while A is open must not unlock on B's close).
5. **State and placement**: open/close state owned by the caller (controlled
   component); the modal doesn't self-close on route change silently —
   navigate-and-close is an explicit decision. Loading/error content inside
   the modal designed like any other container.
6. **Async content races close**: a slow fetch resolved after Esc has a
   guard — late results don't setState into an unmounted dialog or reopen a
   stale one; in-flight work is cancelled or ignored on close.

## Checkpoints

- Focus trapped, restored, and announced; Esc/backdrop per dismissal rules.
- Scroll locked with no shift; stacking verified with two open dialogs.
- Late async results cannot reopen or update a closed dialog.

## Done-when

- Keyboard-only use opens, fills, submits or cancels, and closes with focus
  back on the trigger; screen reader announces the dialog by name.
