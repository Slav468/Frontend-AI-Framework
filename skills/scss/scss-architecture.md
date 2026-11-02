---
name: Scss Architecture
description: Organize SCSS with 7-1 structure and modern @use/@forward modules — no deprecated @import, abstracts produce no CSS, components stay context-free.
tags:
    - scss
tier: extended
---

# Scss Architecture

## Purpose

Deliver the outcome for **Scss Architecture** — the smallest correct change inside the project's existing architecture, conventions and quality gates.

## When To Use

- SCSS/Sass styles, tokens, responsive layout or theming work.
- New partials/folders, or a legacy `@import`-based codebase being modernized.

## Process

Follow `skills/CONTRACT.md` — the canonical 8-step skill process. Apply the scss / styling checkpoints below inside each step.

## Checkpoints (scss / styling)

- Design tokens used; no magic values; file/partial architecture respected.
- Responsive approach (breakpoints/container queries) and `prefers-reduced-motion` handled.
- Focus-visible and interaction states styled consistently.

## Domain specifics

- 7-1 folders: `abstracts/`, `base/`, `components/`, `layout/`, `pages/`, `themes/`, `main.scss`; abstracts emit no CSS.
- **Modern Sass modules**: `@use` with namespaces (`@use 'abstracts/variables' as v;` → `v.$color`), `@forward` in `abstracts/_index.scss` for single-point re-exports.
  `@import` is a finding — deprecated, removed in Dart Sass 3.
- Built-in modules: `math.div()` (not `/`), `sass:color` for color math.
- Members are namespace-scoped: no global variable soup; re-exports are deliberate (`@forward`), not accidental.
- **Abstracts contract**: `abstracts/` holds variables, mixins and functions
  only — it emits no CSS and imports nothing from `components/` or `pages/`.
  A partial that only one component uses lives next to that component,
  not in `abstracts/`.
- **Theming via runtime tokens**: multi-theme = CSS custom properties switched
  by `[data-theme]`, not SCSS `@if` branches that duplicate whole rulesets.
  SCSS variables define the default theme; runtime overrides live in `themes/`.
- **Variables with fallbacks**: SCSS token variables use `!default` (`$color-primary: #0066dd !default;`); every `var()` consumed in component styles includes a fallback
  (`var(--color-text, $color-text)`).

## Done-when

- Styles follow token/architecture conventions; no style regressions; no `@import` introduced, and the structure matches 7-1.
- All `var()` calls have appropriate fallbacks; SCSS token variables use `!default`.
