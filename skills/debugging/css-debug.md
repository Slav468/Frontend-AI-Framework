---
name: Css Debug
description: Diagnose layout and visual bugs — computed styles, specificity, stacking context, and breakpoint evidence.
tags:
  - debugging
---

# Css Debug

## Purpose

Find why layout looks wrong: computed styles, specificity,
stacking context, or breakpoints — proved in Elements panel.

## When To Use

- Layout breaks, overlaps, or shifts at some viewport.
- A style applies here but not there.
- Z-index or overflow behaves unexpectedly.
- A regression appears after a seemingly unrelated change.

## Process

Follow `skills/CONTRACT.md` — the canonical 8-step skill process
(Inspect → Conventions → Reuse → Design → Implement → States →
Validate → Review). Apply the style checkpoints below.

## Style triage

- Inspect computed styles on the broken element: which rule
  wins, which is overridden, and which never applies.
- Walk up the chain: specificity conflict, inheritance, cascade
  layers, containment, and the nearest stacking context —
  z-index never works outside its own context.
- Reduce to the smallest case: one element, one breakpoint, no
  unrelated utilities — then re-add until it breaks.
- Confirm responsive cause: breakpoint, container query, or
  font and image load shifting layout (CLS), not just CSS text.

## Checkpoints (style)

- Winning and losing rules named from computed styles.
- Stacking or specificity cause stated, not assumed.
- Minimal repro isolated before the fix.
- Fix checked at affected breakpoints with no sibling shift.

## Done-when

- Visual cause named with computed-style proof; fix verified
  across breakpoints; a visual guard added where due.
