---
name: Consistency Review
description: Review a changeset for consistency with the codebase — patterns, naming, structure, error handling — so the codebase stays one codebase, not many authors'
styles.
tier: core
tags:
  - quality
---

# Consistency Review

The reviewer's quiet duty: every PR either reinforces the project's existing
patterns or forks them. This review catches forks.

## When To Use

- Reviewing any non-trivial changeset before approval.

## What to check

- **Pattern match**: does the change do things the way neighboring code
  does — same data-fetch approach, same state placement, same modal/tooltip
  mechanism? Two ways to solve one problem in one repo is a finding.
- **Naming**: files, components, hooks, functions follow the established
  vocabulary (`rules/general/naming.md`). `getUserData` next to twenty
  `fetchUser`s is drift.
- **Structure**: new files in the folders siblings use; private helpers not
  exported "for later"; feature boundaries respected.
- **Error & logging style**: errors handled the project way (taxonomy,
  boundaries, toasts), logs via the project's logger (`rules/frontend/logging.md`).
- **Styling**: the recorded methodology (`rules/styling/naming-methodology.md`),
  tokens over hard-coded values, no private breakpoint scale.
- **Tests**: follow the existing test conventions (helpers, factories,
  naming), not a private style.

## Method

1. **Compare against siblings, not memory**: pull the nearest neighboring
   file of each kind (page, hook, service, test) and diff the change against
   it directly — consistency is a property of pairs, and recall of "how we
   do it here" drifts.
2. **Check the recorded decisions first**: `context/decisions.md` and
   `rules/` name the patterns that were chosen — an inconsistency with a
   recorded decision outranks one with an incidental habit.
3. **Report in the format above**: every finding names the diverged-from
   file; a finding you can't point at is a taste, not an inconsistency.

## Report format

- `file:line` — "codebase does X (at `<path>`), this change does Y" — pick
  one: align to X or record a deliberate new pattern in `context/decisions.md`.

## Checkpoints

- Each inconsistency points at the existing pattern it diverges from.
- Deliberate new patterns are recorded, not silently mixed.

## Done-when

- The changeset either follows existing patterns everywhere or explicitly
  introduces and records the new pattern — no silent third way.
