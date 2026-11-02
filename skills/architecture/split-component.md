---
name: Split an Oversized Component
description: Split a bloated component by responsibility into focused
    hooks and child components with zero behavior change.
tags:
    - architecture
tier: extended
---

# Split an Oversized Component

Turn one file that does everything into small pieces that each do one
thing — without changing what the user sees.

## Purpose

End merge conflicts and unreadable files: logic lives in hooks, visuals
in child components, each piece independently testable.

## When To Use

- A component exceeds ~200 lines or mixes fetching, logic, and markup.
- Parallel edits constantly conflict on the same file.

## Method

1. **Map responsibilities first** — data layer, state/logic, visual
   sections. Draw boundaries before moving code.
2. **Hooks before components** — extract one `useX` per concern; the
   component stays presentational.
3. **Explicit props only** — child components receive data via props,
   never via implicit parent state access.
4. **Co-locate the split** — component + hooks + types in one folder;
   public exports unchanged.
5. **Prove zero regression** — existing tests green plus a manual pass
   when coverage is thin.
6. **Split one seam per change** — extract along a single responsibility
   axis at a time; a three-way split in one PR cannot be reviewed or
   reverted cleanly.

## Checkpoints

- Split follows responsibility lines, not arbitrary line counts.
- No prop-drilling chains deeper than two new layers.
- Export surface identical to before the split.
- Each extraction is independently reviewable and revertable.

## Done-when

- Every piece has one clear job; behavior identical, tests green.
