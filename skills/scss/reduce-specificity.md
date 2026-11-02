---
name: Reduce Specificity
description: Flatten selector specificity with @layer, :where() and naming methodology — no !important wars, styles stay overridable and predictable.
tags:
    - scss
tier: extended
---

# Reduce Specificity

## Purpose

Deliver the outcome for **Reduce Specificity** — the smallest correct change inside the project's existing architecture, conventions and quality gates.

## When To Use

- Styles fight each other, `!important` accumulates, overrides need ever-longer selector chains.

## Process

Follow `skills/CONTRACT.md`. Apply the scss / styling checkpoints below inside each step.

## Checkpoints (scss / styling)

- Design tokens used; no magic values; file/partial architecture respected.
- Responsive approach (breakpoints/container queries) and `prefers-reduced-motion` handled.
- Focus-visible and interaction states styled consistently.

## Domain specifics

- Cascade order over specificity: declare layers once
  (`@layer base, components, utilities;`) — an earlier layer always loses
  to a later one regardless of specificity. `!important` inside a layer is
  weaker than `!important` outside it — know the inversion.
- `:where()` wraps zero-specificity defaults (reset-ish styles that any
  component class may override); `:is()` keeps specificity of its most
  specific argument — choose deliberately.
- Cap selector weight: max one class + one pseudo/state
  (`.card.is-active:hover`), never ID/element chains
  (`div#app .sidebar ul li a` is a finding).
- Fight the symptom at the source: an override war means two layers both
  style the same element — move one into the right `@layer`/file, don't
  add a third selector.
- **Variables with fallbacks**: when refactoring, ensure every `var()` call
  includes a fallback (`var(--color-text, #1a1a1a)`). The fallback is the safe
  default if the theme scope is missing. SCSS token variables use `!default`.

## Done-when

- The changed styles override predictably without `!important`, and the
  cascade architecture (layers/files) explains who wins — no profiler
  needed to guess.
- All `var()` calls have appropriate fallbacks; SCSS token variables use `!default`.
