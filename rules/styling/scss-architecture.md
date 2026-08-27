# SCSS Architecture (7-1 style)

File/folder organization for larger SCSS codebases.

## Structure

- `abstracts/` — variables, mixins, functions (no actual CSS output).
- `base/` — resets, typography, global element styles.
- `components/` — one file per UI component.
- `layout/` — header, footer, grid, nav.
- `pages/` — page-specific overrides, kept minimal.
- `themes/` — theme variants if the project supports them.
- `main.scss` — imports everything in the correct cascade order.

## Rules

- Abstracts never produce CSS output directly — only variables/mixins/functions.
- Component partials should be usable independent of page context.
