---
name: Naming Methodology
description: Pick and apply the project's CSS naming methodology (BEM/ITCSS/SMACSS/CUBE/utility/CSS Modules) via detect → ask → record → apply-consistently.
tags:
    - scss
    - css
tier: extended
---

# Naming Methodology

One naming methodology per codebase — chosen by evidence, confirmed by a
human when absent, recorded so it's never asked twice.

## When To Use

- New styles are created and the project's methodology is not yet recorded.
- Naming inconsistency / mixed conventions found in the codebase.

## Method

1. **Detect**: read `context/stack.md` Styling row, then sample real class
   names in the codebase (`block__el--mod` → BEM; `layers/` inverted
   cascade → ITCSS; `*.module.scss` → CSS Modules; utility classes →
   utility-first). See the full catalog in
   `rules/styling/naming-methodology.md`.
2. **Ask** (only when no evidence): present 2–3 options with trade-offs in
   one question block; default BEM for SCSS codebases, utility-first when
   Tailwind is present.
3. **Record**: `context/stack.md` + one-line ADR in `context/decisions.md`.
4. **Apply**: every selector in the change follows the chosen methodology;
   documented combos only (BEM + utilities; CSS Modules + BEM-ish naming).
   Typical BEM violations to catch: elements outside their block,
   `block__el1__el2` chains, modifiers without their block.
5. **Migrate by strangler, not big-bang**: new and changed files follow
   the methodology; untouched legacy files migrate when a change touches
   them anyway. Renaming everything in one PR is how migrations stall.
6. **Enforce, don't rely on review**: express the choice in the lint gate
   (e.g. stylelint selector-pattern rules) when the project has one —
   methodology drift should fail a check, not a review comment.

## Checkpoints

- Methodology identified/asked/recorded before writing selectors.
- New styles fully conform; no per-line mixing of conventions.
- Choice persisted so the next task doesn't re-ask.
- Drift guarded by lint config where available, not by memory.

## Done-when

- The styling choice is recorded in context, and the changed styles follow
  one methodology end to end.
