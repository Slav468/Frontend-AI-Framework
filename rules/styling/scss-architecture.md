# SCSS Architecture (7-1 + Sass modules)

File/folder organization for larger SCSS codebases.

## Structure

- `abstracts/` — variables, mixins, functions (no actual CSS output).
- `base/` — resets, typography, global element styles.
- `components/` — one file per UI component.
- `layout/` — header, footer, grid, nav.
- `pages/` — page-specific overrides, kept minimal.
- `themes/` — theme variants if the project supports them.
- `main.scss` — loads everything in the correct cascade order.

## Rules

- Abstracts never produce CSS output directly — only variables/mixins/functions.
- Component partials should be usable independent of page context.

## Variables with Fallbacks

- **SCSS variables use `!default`** so theme configs can override them:
  `$color-primary: #0066dd !default;`. The `!default` value is the safe baseline.
- **Every `var()` consumed in component styles must include a fallback**:
  `var(--color-text, #1a1a1a)`, `var(--space-md, 1rem)`. The fallback is the
  safe default when the theme scope is missing or the custom property is
  undefined.
- **Bridge SCSS → CSS with fallbacks**: when a SCSS variable feeds a custom
  property, the SCSS value becomes the CSS fallback:
  `color: var(--color-text, $color-text)`.
- **Fallbacks match the value type**: a spacing fallback is a valid spacing
  value, a color fallback is a valid color — not `none` or `initial` unless
  that is genuinely the desired default.

## Modern Sass modules (mandatory for new code)

- `@use` instead of `@import` — `@import` is deprecated and removed in
  Dart Sass 3; never introduce it.
  - Namespaced access: `@use 'abstracts/variables' as v;` then `v.$color`.
    Default namespace = file name; alias with `as v` / drop with `as *`
    (sparingly — defeats namespace clarity).
- `@forward` in entry/partial files to re-export modules:
  `abstracts/_index.scss` forwards variables, mixins, functions so
  components need a single `@use 'abstracts'`.
- Members are private by default module-wise: variables/mixins from a
  module are only visible through its namespace — structure APIs
  deliberately instead of a global variable soup.
- Built-in modules: `sass:math`, `sass:color`, `sass:string` (`math.div()`,
  not `/` division — slash division was removed).
- Migration of legacy code: convert per-folder bottom-up (leaf partials
  first), one PR per folder, never `@import`+`@use` intermixed in one file.
