# Naming Methodology (adaptive)

One naming methodology per codebase, chosen by protocol — not by habit.

## Selection protocol

1. **Detect** from evidence, in order:
    - `context/stack.md` Styling row (previously recorded);
    - codebase class patterns: `block__element--modifier` → BEM; `layers/` +
      inverted cascade (`settings/tools/generic/elements/objects/components/utilities`)
      → ITCSS; single-purpose classes (`flex`, `mt-4`, Tailwind tokens) → utility-first;
      `*.module.css/scss` files → CSS Modules; state-prefixed classes (`.is-visible`,
      `.l-header`, `.u-hidden`) → SMACSS;
    - existing component library conventions (shadcn etc.).
2. **Ask** only if no evidence exists: one question block offering the options
   below with trade-offs, defaulting to **BEM** for SCSS projects and
   **utility-first/CSS Modules** when that stack is already present.
3. **Record**: write the choice to `context/stack.md` and to
   `context/decisions.md` (one-line ADR: what was chosen, why, when). Never
   re-ask on the next task.
4. **Apply consistently**: never mix methodologies in one codebase. Allowed
   documented combos: BEM + utility helpers; CSS Modules + BEM-ish inner naming.

## Catalog

- **BEM** — `block__element--modifier`. Best for: large teams, SCSS, grep-able styles. Typical agent errors: element outside block context (`block__el1__el2`), bare
  modifier without block, styling by element position instead of class.
- **ITCSS** — specificity inverted triangle: settings → tools → generic → elements → objects → components → utilities. Best for: plain CSS/SCSS architecture; pairs with
  7-1 folders. Error: putting components before objects, using `!important` to fix cascade instead of moving a layer.
- **SMACSS** — categories base/layout/module/state/theme (`.is-*`, `.l-*`, `.u-*`). Best for: reading legacy codebases; rarely for greenfield.
- **CUBE CSS** — Blocks + Utilities + design tokens + Exceptions. Best for: modern projects mixing components and utility classes with a token layer.
- **Utility-first** — Tailwind/atomic. Best for: rapid UI, design-token-driven stacks; requires the utility engine to be present — don't hand-roll atomic classes.
- **CSS Modules** — bundler-scoped files (`*.module.scss`), compose via `composes:`. Best for: React/Next component styles; naming inside stays BEM-like but scoping is
  automatic.
- **OOCSS** — separate structure from skin; historical principle, absorbed by the others. Know it to read old code.

## Rules

- The methodology is a project fact, not a per-file choice.
- If a component genuinely doesn't fit, propose a change to the recorded choice (update the ADR) — don't fork conventions silently.
- Migration requests: migrate whole files/folders atomically, never per-line mixed.
