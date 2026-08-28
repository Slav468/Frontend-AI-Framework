---
name: Scss Review
description: Focused review of SCSS-specific risks — @use structure, mixins/placeholders, nesting depth, variable scope — complementing general style review.
tags:
  - scss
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
- **Computed values**: `math.div` over `/` (deprecation), `color.scale`
  over hand-mixed hexes, functions pure (no globals).
- **Cascade output sanity**: check the compiled CSS for surprises — a
  nested block that duplicates rules per breakpoint, selectors longer than
  three parts.
- **Responsiveness/theme**: media queries from the shared scale,
  theme-conditional values via tokens not `@if` per component.

## Report format

- `file:line` — SCSS issue — the compiled-CSS consequence (specificity,
  duplication, deprecation warning) — the structural fix.

## Checkpoints

- `@use`-only imports; nesting within depth; mixins parameterized and used.
- Compiled output spot-checked for specificity/duplication regressions.

## Done-when

- The SCSS diff compiles clean (no deprecation warnings), and the module
  graph, nesting and mixin usage follow the recorded architecture.