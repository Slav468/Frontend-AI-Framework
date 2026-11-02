---
name: Flex Layout
description: Build one-dimensional layouts with flexbox correctly — direction, gap, wrap, alignment, min-width traps — and know when grid is the right tool instead.
tags:
    - scss
tier: extended
---

# Flex Layout

Flexbox is for one axis: a row of items or a column of blocks. Most flex
bugs are direction confusion, forgotten wrapping, or the min-width squeeze.

## When To Use

- Toolbars, button rows, form rows, card internals, nav bars — items in one
  direction with dynamic sizing.

## Method

1. **`gap`, not margins-between-children**: spacing via `gap` handles wrap,
   first/last, and never needs `:last-child` hacks (`snippets/scss/flow.scss`).
2. **Wrapping is a decision**: `flex-wrap: wrap` for content-driven rows
   (tag lists, toolbars); nowrap with `min-width: 0` on shrinking items for
   controlled bars. A row that overflows on narrow screens forgot one of
   these.
3. **The min-width squeeze**: flex items can't shrink below content size by
   default — text truncation inside flex needs `min-width: 0` on the
   flexing child. The "flex child ignores overflow: hidden" mystery is this.
4. **Alignment pairs**: `justify-content` on the main axis, `align-items`
   on the cross axis — say which axis you're solving before writing
   `center` five times. `align-self`/`margin-inline-start: auto` for the
   one-off pusher.
5. **Flex vs grid honestly**: two-dimensional placement (rows AND columns
   aligned) is grid's job — flex in a grid costume produces brittle
   `calc()` hacks (`scss/grid-layout` for those).
6. **Growth ratios explicit**: `flex: 1` vs `flex: 0 0 auto` chosen per
   item; the sidebar that randomly grows forgot which children may flex.
7. **Intrinsic sizing in flex context**: `flex-basis` vs `min-content`/
   `max-content` determine the row's floor and ceiling — when a bar's
   final size surprises you, inspect the item's intrinsic contribution,
   not the flex shorthand.

## Checkpoints

- Gap-based spacing; wrap/min-width handled; axis alignment deliberate.
- No overflow at supported widths; layout holds at content extremes
  (longest label, empty state).
- All `var()` calls have appropriate fallbacks; SCSS token variables use `!default`.
- Flex ratios and intrinsic sizing chosen per item, not left to shorthand
  defaults.

## Done-when

- The layout verified at extreme content (longest string, no content) and
  narrow/wide widths without overflow or squashed text.
- All `var()` calls have appropriate fallbacks.
