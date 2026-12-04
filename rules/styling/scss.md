# SCSS Rules

Conventions for projects using SCSS/Sass.

## Organization

- One partial per component/section; import through a single entry point (`main.scss`).
- Consume the project's token layer instead of repeating raw values: runtime/design
  tokens as CSS custom properties (`var(--color-…)`), compile-time values as Sass
  variables. Never introduce a token the token layer does not own.

## Variables

- **SCSS variables use `!default`** so they can be overridden:
  `$color-primary: #0066dd !default;`. This makes them safe to redeclare in theme
  configs and prevents accidental overwrites.
- **SCSS variables carry a sensible fallback value** — the `!default` value is
  the safe default when no override is provided.
- **Prefer CSS custom properties for runtime theming** (see the Variables
  section of `rules/styling/css.md`); SCSS variables are build-time only. Use
  SCSS variables for math, breakpoints, and values that don't change per theme.
- **When a SCSS variable feeds into a `var()` call, the custom property gets
  the fallback**: `color: var(--color-text, $color-text)` — the SCSS value
  becomes the CSS fallback, bridging build-time and runtime.

### Which variable for which concern

This split is canonical; the styling rules that appear to say otherwise are wrong.

| Concern                                      | Use                                              | Why                                     |
| -------------------------------------------- | ------------------------------------------------ | --------------------------------------- |
| Runtime / design-system tokens: colors, type | **CSS custom property** — `var(--color-primary)` | resolvable at runtime, themeable        |
| Media-query breakpoints                      | **Sass variable** — `$breakpoint-md: 48rem;`     | not allowed in media-query conditions   |
| Grid maths, mixin defaults, build-time maps  | **Sass variable** — `$grid-columns: 12;`         | compile-time, never read by the browser |
| A component's own build-time constant        | **Sass variable, local** — `$avatar-size: 2.25rem;` | scoped and named for the component      |

A Sass variable is **not** a substitute for a runtime custom property: if the
value must be switchable by theme or runtime state, it belongs in the token layer
as a custom property.

### Token ownership

- **Do not create a local `$color-*`, `$spacing-*`, `$font-*` (or a raw hex/
  length value) when the project already provides that token** — reuse it, even
  if the local name reads nicer.
- **Do not duplicate a token's value** in a component: two sources of truth
  drift, and the fallback chain stops matching the runtime value.
- A value the project does not tokenize yet becomes a token first (add to the
  token layer), then is consumed — the same rule as "new visual values get added
  as a token first" in `rules/styling/design-tokens.md`.
- Component-local Sass variables are **not** forbidden: use them when the value is
  truly local and compile-time, and give them a component-scoped name.

### Sass gotcha: custom-property values need interpolation

Inside a custom-property declaration a bare variable is emitted **literally**:

```scss
// BROKEN — compiles to `--color-bg-base: $value;`
@each $name, $value in $dark {
  --color-#{$name}: $value;
}

// CORRECT
@each $name, $value in $dark {
  --color-#{$name}: #{$value};
}
```

The failure is silent: the stylesheet loads, the token resolves to nothing, and
the page falls back to unstyled colours. Interpolate the value as well as the
name. (The same applies to any custom property fed from a variable or function.)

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
- **Always add default values to mixin arguments**: `@mixin card($padding: 0.625rem)` — makes mixins usable without arguments.
- **Use dash notation for mixin names**: `card-generator`, not `cardGenerator`.
- **Prefer pure functions (`@function`) over mixins** when the goal is computing a
  value, not emitting styles: `padding: padding-generator(4, 0.625rem)` instead of
  `@include padding-generator(4, 0.625rem)`.

## Extending

- **Use `%` placeholder selector** for styles meant only for `@extend` — never create classes solely for extension.
- **Create subset extendable classes** (namespace declarations) for grouped variants: `%card.blue`, `%card.red`.

## Build gate: SCSS compiles only on build

`lint`, `tsc` and unit tests do **not** compile SCSS. Token typos, missing
mixins and bad `@use` paths surface only on `npm run build` — green
lint/test means nothing for styles.

- After creating or editing any `*.module.scss`, run `npm run build` as the
  SCSS gate before declaring done.
- See also `policies/behavior/verification-before-completion.md`: the gate
  that compiles the change is the gate that counts.

## File Naming and Imports

- **All imported SCSS file names must start with `_`** (underscore) — signals a partial that doesn't compile to standalone CSS.
- **Use lowercase with dash notation** for file names: `_modal-component.scss`, not `_modalComponent.scss` or `_modal_component.scss`.
- **Never import `.css` files directly** — rename to `_example.scss` and import as a partial.
- **Partials with only mixins/functions must not output CSS** when imported — they should be pure API files.
