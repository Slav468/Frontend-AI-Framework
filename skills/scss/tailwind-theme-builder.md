---
name: Tailwind Theme Builder
description: Build and customize a Tailwind CSS theme (v4/v3) from design tokens — colors, spacing, typography, radius, dark mode — for consistent, token-driven utility
styling.
tags:
  - scss
  - styling
---

# Tailwind Theme Builder

## Purpose

Set up or extend a Tailwind theme so all utilities derive from a single token
source and stay consistent with the existing design language.

## Techniques

### Tailwind v4 (CSS-first)

- Theme lives in CSS via `@theme`: colors, spacing (`--spacing`), fonts, radii.
- Override the default palette by redefining `--color-*` and `--font-*`.
- Dark mode via `@media`/custom variant; tokens adapt automatically.

### Tailwind v3 (config-first)

- Extend `tailwind.config.js`: `theme.extend.colors`, `fontFamily`, `boxShadow`,
  `borderRadius`, `spacing` scale.
- Prefer `extend` over replacing the default scale so you don't lose built-ins.

### Token mapping

- Read design tokens / SCSS design tokens from the project and map them to
  Tailwind theme keys (colors, spacing, type scale).
- Name tokens semantically (`primary`, `surface`, `danger`) not by value.
- Single source of truth: Tailwind theme ↔ design tokens must not drift.
- **Every CSS variable exposed by Tailwind must include a fallback** when
  consumed in component styles: `var(--color-text, #1a1a1a)`. The fallback
  is the safe default if the theme scope is missing.

### Dark mode

- Use a class/strategic `dark:` variant driven by a token-based palette, not
  ad-hoc colors.
- Ensure contrast for dark theme (see accessibility).

### Theme switching

- If theming at runtime, expose tokens as CSS variables and reference them from
  the Tailwind theme so switch is instant (no full re-style).

## Guardrails

- Don't add a whole new CSS framework on top; stick to the Tailwind stack already
  in use (see dependency policy).
- Never hardcode hex in JSX/SCSS when a token exists.
- Keep the theme file small and review-friendly; derive decisions from the design
  tokens.

## Workflow

1. Inspect existing theme + design tokens.
2. Map tokens → Tailwind keys.
3. Extend theme config/v4 `@theme`.
4. Validate: replace hardcoded values with utilities; check dark mode contrast.
