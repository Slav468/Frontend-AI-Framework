# CSS Rules

Baseline CSS conventions, framework-independent.

## Structure

- Prefer class selectors over IDs and element selectors for styling hooks.
- Keep specificity low and flat: `:where()` for zero-specificity defaults, `@layer` to order the cascade (base < components < utilities) instead of specificity wars; avoid deep selector nesting and `!important` (justify the rare exception in a comment).
- Group related declarations logically (box model, typography, color, positioning).
- Use logical properties (`margin-inline`, `padding-block`, `inset-inline-start`) so layouts survive RTL/localization.

## Layout

- Use Flexbox/Grid for layout instead of floats or manual positioning hacks.
- Prefer relative units (`rem`, `%`, `fr`) over hard-coded `px` for anything that should scale.
- Responsive by capability, not only width: container queries for component-level adaptation, `clamp()` for fluid type/spacing, `:has()` for parent-responds-to-child state — with a graceful fallback where the target browsers require it.

## Naming

- Follow the project's methodology — chosen by the protocol in `rules/styling/naming-methodology.md` (detect → ask → record). Don't mix conventions within one codebase; document allowed combos (e.g. BEM + utility helpers).
