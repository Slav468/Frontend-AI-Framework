# CSS Rules

Baseline CSS conventions, framework-independent.

## Structure

- Prefer class selectors over IDs and element selectors for styling hooks.
- Keep specificity low and flat; avoid deep selector nesting and `!important` (justify the rare exception in a comment).
- Group related declarations logically (box model, typography, color, positioning).

## Layout

- Use Flexbox/Grid for layout instead of floats or manual positioning hacks.
- Prefer relative units (`rem`, `%`, `fr`) over hard-coded `px` for anything that should scale.

## Naming

- Follow the project's existing methodology (BEM, utility-first, CSS Modules) — don't mix conventions within one codebase.
