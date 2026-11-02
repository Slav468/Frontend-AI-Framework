---
name: Split Feature
description: Divide an oversized feature into deployable slices — vertical cuts that each ship value, not horizontal layers that ship nothing.
tags:
    - architecture
tier: extended
---

# Split Feature

A feature too big for one PR/iteration gets cut into slices that each ship
working value — vertical cuts through UI + logic + data, not "all the types
first".

## When To Use

- The feature estimate exceeds one PR / sprint and the scope can't shrink.
- Review stalls because one changeset mixes several concerns.

## Method

1. **Cut vertically**: each slice is user-visible or user-adjacent and
   deployable alone — "list + read", then "create", then "edit + delete".
   Horizontal slices ("build the data layer for everything") ship no value
   and rot while waiting.
2. **Order by learning value**: the first slice answers the riskiest
   questions (does the API contract hold? does the UX pattern work?) — not
   the easiest one.
3. **Define slice boundaries explicitly**: what each slice includes, its
   entry point (route/button), and what's explicitly later. A slice without
   a stated "not yet" list regrows into the whole feature.
4. **Keep the trunk shippable**: feature-flag or hidden route for incomplete
   slices; no `// TODO finish in Q3` dead-ends on main.
5. **One pattern per slice**: slice 1 sets the pattern (structure, states,
   tests); later slices copy it. If slice 2 can't reuse slice 1's shape, the
   pattern is wrong — fix it before slice 3.
6. **Slices are additive in production**: each slice deploys over the
   previous one's live data with expand-then-contract changes (nullable
   column first, backfill, then enforce) — a plan where landing slice 3
   breaks slice 1's deployed data is a big-bang wearing a slice costume.

## Checkpoints

- Each slice is independently deployable and demonstrable.
- Slice 1 resolves the highest-risk unknown; each has an explicit out-of-scope.
- Incomplete slices are flag-gated or unreachable from production UI.
- Later slices never require breaking data/schema shipped by earlier ones.

## Done-when

- The slice plan is written (3–5 slices with boundaries), the first slice is
  merged and demonstrable, and each later slice is a copy of its pattern.
