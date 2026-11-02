---
name: Style Debug
description: Debug CSS/SCSS systematically — isolate via computed styles and cascade layers, distinguish inheritance/specificity/layout bugs, verify the fix visually.
tags:
    - scss
    - debugging
tier: extended
---

# Style Debug

## Purpose

Deliver the outcome for **Style Debug** — the smallest correct change inside the project's existing architecture, conventions and quality gates.

## When To Use

- "Styles don't apply", "override doesn't work", layout shifts, style regressions after a change.

## Process

Follow `skills/CONTRACT.md`. Apply the scss / styling checkpoints below inside each step.

## Checkpoints (scss / styling)

- Design tokens used; no magic values; file/partial architecture respected.
- Responsive approach (breakpoints/container queries) and `prefers-reduced-motion` handled.
- Focus-visible and interaction states styled consistently.

## Domain specifics

- **Classify the bug first** (different tools): property _not applied at
  all_ (wrong selector/syntax/layer not loaded) → _applied but overridden_
  (cascade: open DevTools Computed panel, the struck-through winner tells
  the exact source file) → _applied but no visual effect_ (inheritance,
  `display` type making properties inert, collapsed parent) → _layout_
  (box model: check `box-sizing`, collapsed margins, missing `min-width: 0`
  in flex children).
- **Isolate**: disable suspects in DevTools before editing; reproduce at
  the component level, not page level; check the compiled CSS, not the
  SCSS, for what actually shipped (mixin/`@use` surprises show here).
- **Cascade forensics**: same property from two sources → the Computed
  panel shows both with their `@layer`/file origin; the fix is moving one
  source, not adding a third with `!important`.
- **Variable fallbacks**: if a `var()` resolves to an invalid value
  (missing custom property, no fallback), the property inherits or falls
  back to initial — check Computed panel for unexpected `initial` values.
  A missing fallback is a finding.
- Verify the fix at all breakpoints/states it touches, then check the
  sibling components that shared the stylesheet.

## Done-when

- Root cause named (selector/cascade/layout) with evidence from DevTools,
  the fix is minimal, and no neighboring rule silently changed.
- All `var()` calls have appropriate fallbacks; SCSS token variables use `!default`.
