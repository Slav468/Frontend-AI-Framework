---
name: Ui Review
description: General UI review of a changeset — visual correctness, states, a11y basics, consistency with the system — the pass every UI diff gets before a specialist
review.
tags:
  - ui
tier: extended
---

# Ui Review

The first review any UI change gets: does it look right, behave right in
every state, and stay inside the design system — before domain-specific
reviews (a11y, responsive, SEO) go deep.

## When To Use

- Reviewing any changeset that renders UI.

## What to check

- **Visual correctness**: matches design/spec; tokens from the scales
  (`scss/design-tokens`); alignment/rhythm consistent with neighboring UI;
  no hardcoded one-offs.
- **State completeness** (`ui/interaction-states`, `loading-states`,
  `empty-states`): hover/focus/active/disabled on interactive elements;
  loading/empty/error for data views. One missing state per element is the
  most common UI review finding.
- **System consistency**: existing primitives used instead of parallel
  builds (is there already a Button/Modal?); spacing/typography patterns
  match the system; icon set consistent.
- **A11y basics** (deep pass in `quality/accessibility-review`): semantic
  elements, labels, focus visible, contrast — catch the cheap ones now.
- **Behavior**: keyboard operability of new interactions; text overflow
  and truncation deliberate; z-index additions justified (a new z-index
  war is a finding).
- **Responsiveness basics** (`ui/responsive-review` for depth): no
  overflow at the supported minimum width.
- **Hard interface MUSTs** (`ui/interface-guidelines`): hit targets ≥24px
  (mobile ≥44px), mobile input font-size ≥16px, focus never removed without
  replacement, URL reflects shareable state, no `transition: all` — the
  non-negotiables from the distilled industry checklist.

## Report format

- `file:line` or element — finding — the state/breakage the user hits —
  fix or system reference ("use `<Button variant='ghost'>`").

## Checkpoints

- Every interactive element and data view checked against the state
  matrices.
- Primitives reused; deviations from the system justified.

## Done-when

- The diff is walked element by element with states exercised in the
  browser, findings rated (blocker/should-fix/note), and system-level
  fixes referenced rather than ad-hoc.
