---
name: Shared Code Review
description: Review shared/lib code for promotion-worthiness — used twice with one shape, no feature leakage, no premature abstractions — before it hardens into
everyone's dependency.
tags:
  - architecture
tier: extended
---

# Shared Code Review

Shared code is the codebase's API: harder to change than any feature. Review
promotions into `shared/`/`lib/`/`common/` with that bar in mind.

## When To Use

- A PR adds to or changes shared modules (utils, hooks, components, types).
- A feature's "shared" candidate wants promotion.

## What to check

- **Rule of two, honestly applied**: promoted because two real call sites
  exist with compatible shapes — or because one author guessed? Premature
  shared code with speculative options (`mode?: "a" | "b"`) is a finding.
- **Feature leakage**: shared code mentioning a feature's domain (order,
  cart, invoice) isn't shared — it's misplaced. The reverse check: does it
  import from features? (It must not.)
- **API surface**: minimal exports, named for what it does (not `helpers`,
  `misc`, `utils2`), no boolean-flag soup, no default exports for components.
- **Change safety**: who consumes it (grep consumers before signature
  changes); does a change here silently alter every feature (font/spacing/
  fetch behavior)? Shared changes need the same care as API changes.
- **Tests**: shared code is tested directly — its consumers trust it, so a
  bug multiplies across all of them.
- **AHA over DRY on first duplication**: the second copy is a candidate, not
  a verdict — promote on the third use or when the two shapes stop diverging
  (AHA: avoid hasty abstractions). A shared helper edited every time either
  consumer changes was promoted too early.
- **Removal path**: every promotion states how it dies — deprecated export
  with a migration note, one-PR codemod or grep-verified call-site updates.
  Shared APIs without an owner (`CODEOWNERS`) and without a removal story
  accumulate into an unmaintainable `utils/` swamp.

## Checkpoints

- Promotion justified by ≥2 real consumers; no domain leakage either way.
- Exports minimal and tested; consumers verified after signature changes.

## Done-when

- The shared module could ship to a stranger's codebase: no feature words,
  minimal surface, tests green, consumers enumerated.
