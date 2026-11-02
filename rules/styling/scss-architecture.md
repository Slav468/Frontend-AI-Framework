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

## CSS Modules invariant: no global selectors inside `*.module.scss`

Turbopack rejects any CSS Module that contains a pure (global) selector:
`Selector * is not pure. Pure selectors must contain at least one local class
or id`. A `base/reset` partial full of bare selectors (`*`, `a`, `button`,
`img`) therefore breaks the build the moment it is `@use`d inside a module.

- `base/reset` (and any partial with bare element selectors) is loaded
  **only globally** — once, through the root layout into `global.scss`.
  Never `@use` it inside a `*.module.scss`.
- Inside `*.module.scss` only local classes are allowed. Shared values arrive
  via `@use 'abstracts'` (variables/mixins/functions — no CSS output), never
  via a partial that emits selectors.

```scss
// BROKEN — reset's `*` poisons the module, Turbopack fails with "not pure"
@use 'base/reset';
.card { ... }

// CORRECT — module stays local, reset already applies globally
@use 'abstracts' as *;
.card { ... }
```

## Variables with Fallbacks

Canonical rule lives in `rules/styling/scss.md` — do not restate it here, so the
two files cannot drift apart. For 7-1 specifically:

- `abstracts/` owns every token; component partials consume it and never declare
  their own `$color-*` / `$spacing-*` / `$font-*` when a token already exists.
- Component styles consume custom properties with a fallback
  (`var(--color-text, #1a1a1a)`); the fallback mirrors the token value so the
  page stays readable when the theme layer is missing.
- Build-time values (breakpoints, grid maths) remain Sass variables and live in
  `abstracts/` too — media queries cannot read custom properties.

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
