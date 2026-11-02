---
name: Scss Review
description: Focused review of SCSS-specific risks — @use structure, mixins/placeholders, nesting depth, variable scope — complementing general style review.
tags:
    - scss
tier: extended
---

# Scss Review

Beyond selectors and tokens (see `quality/scss-review`), SCSS adds its own
failure modes: module graph hygiene, mixin sprawl, nesting that compiles
into specificity monsters.

## When To Use

- Reviewing `.scss` changes that touch structure: `@use`, mixins,
  placeholders, shared partials.

## What to check

- **Module graph**: `@use` with namespaces (no `*`), variables/config via
  `with ()` configuration, no circular partials; `@import` is deprecated —
  new occurrences are findings (`rules/styling/scss-architecture.md`).
- **Nesting depth**: ≤3 levels; nested `&` selectors that produce
  compound selectors (`&-item &-title`) multiplying specificity;
  `&:hover` on containers that really mean "the child".
- **Mixins/placeholders**: mixin for generated variations with parameters,
  placeholder (`%`) for pure extension; mixins that emit one property or
  never vary are candidates for inlining; no utility-mixin graveyard.
  Mixins must have default values for arguments; prefer `@function` for
  value computation; use dash notation for mixin names.
- **Computed values**: `math.div` over `/` (deprecation), `color.scale`
  over hand-mixed hexes, functions pure (no globals).
- **Cascade output sanity**: check the compiled CSS for surprises — a
  nested block that duplicates rules per breakpoint, selectors longer than
  three parts.
- **Responsiveness/theme**: media queries from the shared scale,
  theme-conditional values via tokens not `@if` per component.
- **Variables with fallbacks**: every `var(--x)` consumed in component
  styles must include a fallback (`var(--x, <value>)`); flag bare `var()`
  calls that break if the theme scope is missing. SCSS token variables
  must use `!default` so they are overridable.
- **Selectors**: no tag selectors (`p`, `a`) outside content-specific rules;
  no ID selectors for styling; no combinations on a single line
  (`.content-box.wide-box`); media queries placed inside the selector block.
- **File naming and imports**: partials start with `_`, lowercase with dash
  notation; no direct `.css` imports; mixin/function partials emit no CSS.

## Report format

- `file:line` — SCSS issue — the compiled-CSS consequence (specificity,
  duplication, deprecation warning) — the structural fix.

## Checkpoints

- `@use`-only imports; nesting within depth; mixins parameterized and used.
- Compiled output spot-checked for specificity/duplication regressions.
- All `var()` calls have fallbacks; SCSS token variables use `!default`.
- Selectors follow rules (no tag/ID, no inline combinations, media queries inside blocks).
- File naming follows conventions (`_` prefix, dash notation).

## Done-when

- The SCSS diff compiles clean (no deprecation warnings), and the module
  graph, nesting and mixin usage follow the recorded architecture.
- All `var()` calls have appropriate fallbacks; SCSS token variables use `!default`.
