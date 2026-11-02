---
name: Tailwind Theme Builder
description:
    Build and customize a Tailwind CSS theme (v4/v3) from design tokens — colors, spacing, typography, radius, dark mode — for consistent, token-driven
    utility styling.
tags:
    - scss
    - styling
tier: extended
---

# Tailwind Theme Builder

A Tailwind theme is a design-token projection: utilities must derive from the
token source, not from ad-hoc values in markup. The senior bar: one palette,
semantic names, and zero hex codes in JSX.

## When To Use

- Setting up Tailwind in a project that already has design tokens.
- Extending/customizing theme (colors, type scale, radius) or wiring dark
  mode / runtime theming.

## Method

1. **Match the installed major first**: Tailwind v4 is CSS-first — the theme
   lives in CSS via `@theme` (`--color-*`, `--spacing`, `--font-*`,
   `--radius-*`); overriding a default color means redefining its
   `--color-*` variable. Tailwind v3 is config-first —
   `tailwind.config.js` with `theme.extend.colors`, `fontFamily`,
   `boxShadow`, `borderRadius`, spacing scale. Check
   `package.json`/config presence before editing; mixing v3 config habits
   into a v4 project silently does nothing.
2. **Prefer `extend` over replacement** (v3): `theme.extend` keeps the
   built-in scale available; replacing the whole `colors` map deletes
   defaults other code still references. Full replacement is justified only
   for a deliberate, documented palette lock.
3. **Map tokens semantically, one source of truth**: read the project's
   design tokens (`skills/scss/design-tokens.md`) and map them to theme keys
   with semantic names (`primary`, `surface`, `danger`) — never by value
   (`blue-500-secondary`). The Tailwind theme and the token source must not
   drift: generate one from the other where tooling allows; otherwise a
   review rule that token changes update both.
4. **CSS variables with fallbacks at consumption**: when component styles
   consume theme-exposed variables, include the safe default —
   `var(--color-text, #1a1a1a)` — so a missing theme scope degrades instead
   of going transparent.
5. **Dark mode from the token palette**: drive `dark:` via the project's
   established mechanism (class strategy or media) backed by a token-based
   dark palette — not scattered `dark:` utilities with hand-picked colors.
   Check contrast for every dark pair (`skills/quality/accessibility-review.md`).
6. **Runtime theming through variables**: expose tokens as CSS custom
   properties and reference them from the theme (`--color-primary:
var(--brand-primary)`) so a theme switch updates variables at the root —
   instant, no rebuild, no full re-style.

## Checkpoints

- Theme extends the installed Tailwind major's idioms (v4 `@theme` / v3
  `extend`).
- Utility values trace to design tokens; semantic names; no drift between
  token source and theme.
- Theme variable consumption uses fallbacks; dark palette contrast-checked.
- No second CSS framework added; no hex literals in JSX/SCSS where a token
  exists.

## Done-when

- Replacing a token value restyles every consumer (utilities and component
  CSS) from one place, and a grep for hardcoded hex in markup comes back
  empty for the touched code.
