---
name: Extract Module
description: Pull a cohesive piece of logic out of a bloated file/feature into a properly placed, well-interfaced module — without changing behavior.
tags:
    - architecture
tier: extended
---

# Extract Module

Move a cohesive responsibility out of a file that does too much, so it can be
found, tested and reused — with behavior provably unchanged.

## When To Use

- A file mixes responsibilities (data + UI + formatting) and grows past the
  team's read-in-one-sitting size.
- The same logic is copy-pasted across features and drifts.

## Method

1. **Choose the seam, not the scissors**: extract one responsibility with its
   data, not a random half of a function. Name the module after the
   responsibility; if you can't name it, it isn't one.
2. **Placement follows the project's structure**: shared logic →
   `shared/`/`lib/`, feature-private → stays inside the feature folder
   (`rules/architecture/folder-structure.md`). Don't promote to shared until
   two features actually need it.
3. **Move, then interface**: cut-paste code, fix imports, define the public
   interface (exported functions/types only); everything else stays private.
   No reformatting, no "small improvements" in the move commit.
4. **Prove behavior is unchanged**: tests moved with the code pass untouched;
   where coverage was thin, add characterization tests BEFORE moving.
5. **Update the origin**: the original file keeps a thin delegation or loses
   the dead code entirely — no husk with 200 unused lines left behind.
6. **Name the placement decision**: when the module stays feature-private
   instead of moving to `shared/`, say why in the PR — "not yet needed
   elsewhere" is a decision, silence is an accident waiting to be
   copy-pasted.

## Checkpoints

- One responsibility per new module; interface minimal (no "just in case"
  exports).
- Move commit contains only the move; behavior verified by tests run before
  and after.
- Placement (feature vs shared) explicitly justified in the change.

## Done-when

- Old call sites use the new module, build/tests green, and the diff shows
  move-only changes (verifiable in review).
