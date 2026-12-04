---
name: Grid Layout
description: Build two-dimensional layouts with CSS grid — named areas, repeatable tracks, auto-fit card grids, subgrid for aligned children — without magic numbers.
tags:
  - scss
tier: extended
---

# Grid Layout

Grid is for two dimensions: page shells, card grids, dashboard panels, forms
with aligned labels. Define tracks by intent, not by pixel archaeology.

## When To Use

- Page-level shells, repeatable card/list grids, alignment of both rows and
  columns.
- A flex layout needed `calc()` gymnastics to align two axes — that's grid.

## Method

1. **Track patterns over magic numbers**: `repeat(auto-fill, minmax(15rem,
   1fr))` for responsive card grids (no media queries needed), explicit
   `grid-template-columns` for fixed shells, `minmax()` for sidebar/content
   splits (`snippets/scss/container.scss` for page frames).

2. **Name the areas** for page/component shells: `grid-template-areas`
   makes the layout readable and re-orderable per breakpoint by editing a
   string — reordering via area names beats re-parenting DOM for
   responsive shifts.
3. **`gap` on both axes** (`snippets/scss/flow.scss`); item placement via
   `grid-column: span 2` / named lines — never negative margins to "fix" a
   gap.
4. **Subgrid when children must align to the parent's tracks** (card
   internals aligning across a grid) where support allows; otherwise a
   shared internal grid definition.
5. **Overflow discipline**: tracks sized `minmax(0, 1fr)` when children can
   overflow (prevents the 1fr-tracks-don't-shrink blowout); long unbroken
   strings get `overflow-wrap`.

## Checkpoints

- Tracks/areas declarative (no magic hard-coded lengths in item styles); gaps
  via `gap`.
- Card grids verified at 2, 5, and 50 items; shell verified at all
  supported widths.
- All `var()` calls have appropriate fallbacks; SCSS token variables use `!default`.

## Done-when

- The grid reflows at breakpoints by changing track/area definitions only,
  and children align without per-item pixel hacks.
- All `var()` calls have appropriate fallbacks.
