# SCSS Rules

Conventions for projects using SCSS/Sass.

## Organization

- One partial per component/section; import through a single entry point (`main.scss`).
- Use variables for colors, spacing, and typography instead of repeating raw values.

## Variables

- **SCSS variables use `!default`** so they can be overridden: `$color-primary: #0066dd !default;`. This makes them safe to redeclare in theme configs and prevents accidental overwrites.
- **SCSS variables carry a sensible fallback value** — the `!default` value is the safe default when no override is provided.
- **Prefer CSS custom properties for runtime theming** (see `rules/styling/css.md` Variables section); SCSS variables are build-time only. Use SCSS variables for math, breakpoints, and values that don't change per theme.
- **When a SCSS variable feeds into a `var()` call, the custom property gets the fallback**: `color: var(--color-text, $color-text)` — the SCSS value becomes the CSS fallback, bridging build-time and runtime.

## Nesting

- Limit nesting to 3 levels deep — deeper nesting signals the selector should be split or the markup restructured.
- Use `&` for state/modifier selectors (`&:hover`, `&.is-active`), not full re-declarations.

## Mixins/Functions

- Extract repeated patterns (media queries, common layouts) into mixins — but avoid mixins for single-use styles.
