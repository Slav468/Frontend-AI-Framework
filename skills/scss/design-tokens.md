---
name: Design Tokens
description: Define and evolve the design token scale — colors, spacing, type, radii, motion — so values have one source of truth and themes stay swappable.
tier: core
tags:
  - scss
  - design-system
---

# Design Tokens

Every hard-coded value is a future redesign tax. Tokens turn "all our blues"
into one map — named by role, not by appearance.

## When To Use

- The same hex/px values recur across files, or theming (dark mode,
  white-labeling) is on the roadmap.
- A new token is needed and the scale must stay coherent.

## Method

1. **Name by role, not by value**: `color-action-primary`, `space-3`,
   `radius-card` — not `$blue-500` (dies at rebrand) and not `space-small`
   (dies at rescale). The name answers "what is this for", not "what does it
   look like" (`rules/styling/design-tokens.md`).
2. **Scales before ad-hoc values**: spacing/type/radii on a stepped scale;
   a one-off `13px` is either `space-3` or a mistake. Compose: derived
   tokens (hover = primary's shifted shade) reference base tokens.
3. **Register in one place**: the tokens file is the only place values
   appear; components read tokens only. New tokens get a one-line reason in
   the file, and map to the design source (Figma variables) if one exists.
   **SCSS token variables use `!default`** (`$color-primary: #0066dd !default;`)
   so theme configs can override them safely.
4. **Theming baked in from day one**: tokens defined per theme scope
   (`[data-theme]`/class) even with one theme — switching later without the
   structure is a rewrite.
5. **Audit consumption**: grep raw hex/px in styles after the token pass;
   new exceptions need inline justification. Primitives (raw palette) stay
   out of component code — only semantic tokens are consumable.
6. **Fallbacks everywhere**: every `var()` consumed in component styles
   must include a fallback (`var(--color-text, #1a1a1a)`). The fallback is
   the safe default when the theme scope is missing. Bridge SCSS → CSS by
   using the SCSS variable as the fallback: `var(--color-text, $color-text)`.

## Checkpoints

- Token names role-based; scale-based; single source registered.
- Themes structured; component code contains zero raw values (or justified).
- All `var()` calls have appropriate fallbacks; SCSS token variables use `!default`.

## Done-when

- The audited scope consumes only semantic tokens, a theme-scope switch
  demonstrably recolors without component edits, and the token list matches
  the design source.
- All `var()` calls have appropriate fallbacks; SCSS token variables use `!default`.
