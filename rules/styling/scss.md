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
- **Best practice**: prefer flat selectors over nesting when possible — `.level-1`, `.level-2`, `.level-3` instead of nested hierarchy.

## Selectors

- **Avoid tag selectors** (`p { ... }`, `a { ... }`) outside content-specific rules — create helper classes or scope to content blocks instead.
- **Avoid ID selectors** for styling — use class selectors for lower specificity and reusability.
- **Avoid combinations of selectors on a single line** (`.content-box.wide-box`, `.button:after`) — use nesting with `&` or separate classes.
- **Place media queries inside the selector block** they modify, not in a separate location — keeps related styles together.
- **Use attribute selectors** (`[data-modal]`, `[aria-expanded]`) for JS-related state and functionality hooks.

## Mixins/Functions

- Extract repeated patterns (media queries, common layouts) into mixins — but avoid mixins for single-use styles.
- **Avoid mixins for applying styles** — prefer `@extend` with `%` placeholder selectors or utility classes for shared styles.
- **Always add default values to mixin arguments**: `@mixin card($padding: 10px)` — makes mixins usable without arguments.
- **Use dash notation for mixin names**: `card-generator`, not `cardGenerator`.
- **Prefer pure functions (`@function`) over mixins** when the goal is computing a value, not emitting styles: `padding: padding-generator(4, 10px)` instead of `@include padding-generator(4, 10px)`.

## Extending

- **Use `%` placeholder selector** for styles meant only for `@extend` — never create classes solely for extension.
- **Create subset extendable classes** (namespace declarations) for grouped variants: `%card.blue`, `%card.red`.

## File Naming and Imports

- **All imported SCSS file names must start with `_`** (underscore) — signals a partial that doesn't compile to standalone CSS.
- **Use lowercase with dash notation** for file names: `_modal-component.scss`, not `_modalComponent.scss` or `_modal_component.scss`.
- **Never import `.css` files directly** — rename to `_example.scss` and import as a partial.
- **Partials with only mixins/functions must not output CSS** when imported — they should be pure API files.
