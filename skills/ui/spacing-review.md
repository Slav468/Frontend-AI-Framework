---
name: Spacing Review
description: Audit vertical rhythm and spacing consistency against the token scale — one-off margins, magic numbers, mixed gaps — before the layout drifts into
archaeology.
tags:
  - ui
tier: extended
---

# Spacing Review

Spacing is the quiet half of design quality. One-off margins accumulate
into pages that no scale can fix retroactively; review spacing as system
conformance, not taste.

## When To Use

- Reviewing layout/UI changesets, or a page looks "off" without an obvious
  bug.

## What to check

- **Token conformance**: every margin/padding/gap from the spacing scale
  (`scss/design-tokens`); magic numbers (`margin: 13px 0 7px`) are findings
  — each is either a scale value in disguise or a design decision that
  belongs in the scale.
- **Rhythm**: vertical spacing between sibling sections follows a pattern
  (section gaps > element gaps > intra-component gaps); mixed `margin-top`/
  `margin-bottom` conventions in one tree collapse or double — pick the
  project's convention (`margin-top` or gap-based) and flag the mix.
- **Grouping reads correctly**: proximity encodes relationship — items
  closer than their group's gap; a heading equidistant between sections
  reads as attached to both.
- **Component vs layout responsibility**: components own internal padding;
  parents own gaps around children. A component with external margins
  breaks every layout it enters.
- **Responsive spacing**: scale steps at breakpoints as designed, not
  uniform shrink; touch-adjacent spacing (tap separation ≥8px) on mobile.
- **Empty/extreme states**: spacing holds with zero items, one item, and
  long content (no collapsing stacks, no orphan paddings).

## Report format

- `file:line` — value found → token it maps to (or the scale gap to close)
  — the visual consequence (rhythm break, grouping ambiguity).

## Checkpoints

- No raw spacing values outside tokens; ownership (internal vs external
  spacing) respected.
- Rhythm verified at content extremes and breakpoints.

## Done-when

- The audited scope consumes the spacing scale exclusively, groupings read
  correctly by proximity, and one-off values are either tokenized or
  promoted to the scale deliberately.
