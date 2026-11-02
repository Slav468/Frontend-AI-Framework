---
name: Dead Code Review
description: Find and remove unreachable, unused and commented-out code with evidence — every removal backed by a search, every "maybe used" case verified, not guessed.
tier: extended
tags:
    - quality
---

# Dead Code Review

Dead code is read by every future maintainer. Remove it with proof, not a
hunch — and keep git as the archive.

## When To Use

- A module/feature was replaced or deleted and its leftovers linger.
- Periodic hygiene pass, or "what does this even call" moments in review.

## What to check

- **Unreachable exports**: exported functions/components with zero import
  sites (grep per symbol, including dynamic imports and string-based
  references in configs/routes — the reason "maybe used" needs a check).
- **Commented-out code**: delete; the git history holds it better. A
  comment explaining _why_ code is absent stays; the code itself goes.
- **Zombie files**: components/hooks/utils imported by nothing; empty or
  near-empty utility files; deprecated folders with one orphan inside.
- **Disabled flags**: code behind feature flags fully rolled out (or
  abandoned) — clean the flag and the dead branch per the flag's lifecycle.
- **Dead dependencies**: packages whose only consumer was the deleted code
  (see `optimization/dependency-optimization`).

## Method

1. Grep each candidate symbol across the repo (all extensions, configs
   included) before removal.
2. Remove in one mechanical PR — deletions only, no "while I'm here" edits.
3. Build + full test suite + smoke the affected route in the running app.

## Report format

- Removed item — evidence (zero references, flag status) — LOC/package
  delta. Anything uncertain is left and listed as "needs human check".

## Checkpoints

- Every removal has reference evidence; nothing removed on vibes.
- Verification suite passes on the deletion-only diff.

## Done-when

- The listed dead code is gone, the diff is deletions-only and green, and
  uncertain cases are explicitly handed to a human.
