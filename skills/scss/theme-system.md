---
name: Theme System
description: Design theming with CSS custom properties as the runtime contract and SCSS variables as build-time only — dark mode, density and brand switching without FOUC.
tags:
  - scss
tier: extended
---

# Theme System

## Purpose

Deliver the outcome for **Theme System** — the smallest correct change inside the project's existing architecture, conventions and quality gates.

## When To Use

- Light/dark themes, brand variants, density modes, or token restructuring.

## Process

Follow `skills/CONTRACT.md`. Apply the scss / styling checkpoints below inside each step.

## Checkpoints (scss / styling)

- Design tokens used; no magic values; file/partial architecture respected.
- Responsive approach (breakpoints/container queries) and `prefers-reduced-motion` handled.
- Focus-visible and interaction states styled consistently.

## Domain specifics

- **Split the token layers**: SCSS variables compile away — use them for
  build-time math only; CSS custom properties (`--color-bg`) are the
  runtime theme contract, redefined per theme scope (`:root[data-theme="dark"]`,
  `[data-density="compact"]`). Never hardcode hex in components — theme
  values resolve through the token contract.
- Semantic tokens, not raw: components read `--color-surface`,
  `--color-text-primary`; the dark theme remaps those, not every component.
- **Every `var()` must include a fallback** — `var(--color-text, #1a1a1a)`,
  `var(--space-md, 1rem)`. The fallback is the safe default when the theme
  scope is missing or the custom property is undefined. Bridge SCSS → CSS by
  using the SCSS variable as the fallback: `var(--color-text, $color-text)`.
- **SCSS token variables use `!default`** so theme configs can override them
  safely: `$color-primary: #0066dd !default;`.
- Apply the theme class/attribute **before first paint** (inline script in
  `<head>` reading localStorage/system preference) — otherwise dark mode
  flashes white (FOUC).
- System preference default: `@media (prefers-color-scheme: dark)` for the
  unset state; user choice stored and wins over system.
- Contrast verified per theme pair (`4.5:1` text) — a "dark theme" with
  `--color-text: #999` on `#222` is a finding; respect `forced-colors`.

## Done-when

- Switching themes touches only token definitions, no component CSS; no
  flash of wrong theme; contrast verified in both themes.
- All `var()` calls have appropriate fallbacks; SCSS token variables use `!default`.
