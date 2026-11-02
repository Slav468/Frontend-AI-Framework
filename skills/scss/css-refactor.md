---
name: Css Refactor
description: Restructure existing CSS without visual change — screenshot-based baseline, specificity reduction, token extraction, dead selector removal — one safe move at
a time.
tags:
  - scss
tier: extended
---

# Css Refactor

CSS refactoring's hardest constraint: nothing may visually change. Establish
the visual baseline, then restructure with proof at each step.

## When To Use

- Styles accreted into specificity wars, `!important` chains, or a global
  stylesheet nobody dares touch.
- Before a redesign/token migration that needs a sane cascade first.

## Method

1. **Baseline the current look**: screenshots of affected pages/views
   (states included — hover, focus, error) before touching anything;
   visual-diff tooling if available, otherwise a curated page list checked
   manually after each move.
2. **Order by cascade risk**: (1) delete dead selectors (verify class usage
   in markup first), (2) collapse duplicate/near-duplicate blocks into
   shared rules, (3) extract raw values to tokens, (4) flatten specificity
   — highest-depth selectors first, removing `!important` pairs together
   with the override that forced them. When extracting to tokens, **every
   `var()` must include a fallback** (`var(--color-text, #1a1a1a)`) — the
   fallback is the safe default if the theme scope is missing.
3. **One move per commit**: deletions, extractions and specificity changes
   are separate commits — a visual regression in a mixed diff is
   unattributable.
4. **Never "improve" while moving**: renaming classes is fine if markup
   updates in the same commit; adjusting values "slightly" is a behavior
   change and goes to a separate PR.
5. **Prove each step**: run the visual check after every commit; revert the
   step, don't debug forward, when something shifts. When the goal includes
   specificity reduction, compare per _subject + applied states_ (rightmost
   compound + its pseudo-classes, `:is()` expanded), not full selector
   strings — flattening `.card .icon` to `.icon` changes the selector chain
   by design, and a full-string diff will "fail" a correct refactor.

## Checkpoints

- Visual baseline recorded; every commit verified against it.
- Specificity monotonically decreasing; each `!important` removed with its
  forcing override.
- All `var()` calls have appropriate fallbacks; SCSS token variables use `!default`.

## Done-when

- The refactor diff is structure-only, visual checks pass on all curated
  views, and the specificity/`!important` count measurably dropped.
- All `var()` calls have appropriate fallbacks; SCSS token variables use `!default`.
