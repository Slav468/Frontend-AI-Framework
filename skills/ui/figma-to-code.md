---
name: Figma To Code
description: Convert Figma designs to code faithfully — tokens, layers, variants and responsive intent mapped to real components, with deviations reported instead of guessed.
tags:
  - ui
tier: extended
---

# Figma To Code

Translate a design into the project's component system — pixel-honest where
it matters, token-driven everywhere, and never silently inventing design.

## When To Use

- A Figma frame/link is provided for implementation.
- Discrepancies between implemented UI and the design need reconciliation.

## Read the design first

- Extract structure before styling: what are the components, variants,
  auto-layout directions, and repeated items? A frame is not a flat image —
  layers/names express intent (`Button/Primary`, `Card`, spacing tokens).
- Map design tokens to the project's tokens: colors, spacing, radii, type
  scale. If the design uses a value with no project token (odd `#7c3aed`
  hex, arbitrary `13px`), **flag it** — don't hardcode silently. Ask or use
  the nearest token and state the deviation.
- Read responsive intent from constraints/auto-layout (fixed vs fill vs
  hug) — the design's breakpoints are hints, not specs; adapt mobile-first.

## Implementation discipline

- One component per design component; variants → props (`size`, `variant`),
  not duplicated markup. Wire to the design system (see `ui/shadcn-blocks`)
  before hand-rolling.
- Typography/spacing from tokens (`clamp()` for fluid type if the design
  scales); images with explicit dimensions + `next/image`-style handling;
  icons as the project's icon set.
- Deviations the design can't express — hover/focus/active states, error
  states, loading, empty, overflow behavior — are **your job to design**:
  implement them consistently with the system and list them in the summary.

## Verification

- Side-by-side at the design's breakpoints; check container adaptations.
- Keyboard/focus/a11y pass (see `quality/accessibility-review`); reduced
  motion respected.
- Report: what matches, what deviates (token gaps, impossible states), what
  you added beyond the design and why.

## Checkpoints

- Colors/spacing/type from tokens; token gaps flagged, not hardcoded.
- Design variants → component props; added states (hover/focus/error) exist.
- Responsive + a11y verified; deviations explicitly reported.

## Done-when

- Implemented UI matches the design at all breakpoints, passes a11y, and the
  summary lists every deviation and every state added beyond the design.
