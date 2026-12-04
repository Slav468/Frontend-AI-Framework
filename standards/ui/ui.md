# UI Standard

Verifiable UI consistency requirements: design system, figma handoff,
responsiveness, visual quality.

## Requirements

1. **Design tokens as the single source.** Colors, type, spacing, radii and
   shadows come from tokens, not component-local literals. Components consume
   tokens; themes remap tokens without editing components.
   **Every `var()` carries a fallback** — `var(--color-text, #1a1a1a)`, never a
   bare `var(--color-text)`. The fallback is what renders while the theme
   stylesheet is still loading, and its absence is a silent failure: the
   declaration is simply invalid, so the property falls back to initial or
   inherited, and the component looks unstyled rather than broken. A bare
   `var()` in a component is a defect, not a style choice.
   Token declarations themselves (`:root { --color-text: … }`) are exempt — there
   is no earlier value to fall back to. For the Sass-side gotcha with custom
   properties inside `@each` loops, see `rules/styling/scss.md`.
2. **Component library.** Reusable UI is built as a small internal library
   (design-system layer) rather than duplicated per feature. New UI starts from
   the existing set (`template ui/*`, skills `ui/*`); reinventing a button is a
   smell.
3. **Figma handoff.** Implement from the locked design: match spacing, type,
   color and states (hover/active/focus/disabled/error). If the design lacks a
   needed state, flag it instead of guessing. Deviations are intentional and
   documented.
4. **Responsive behavior.** Mobile-first; no horizontal scroll at ≥ 320px
   viewport (a device test width, not a stylesheet value); touch
   targets ≥ 2.75rem for primary actions; tables/forms degrade gracefully.
5. **Visual consistency.** Consistent alignment, spacing rhythm
   (token scale), type hierarchy, and interaction feedback across pages. No
   one-off shadows/borders that fight the system.
6. **States and emptiness.** Every card/table/page handles loading, empty,
   error and populated states (see `snippets/react/*-state.tsx`).

## Verification

- Manual review on the changed screens at ≥ 3 widths (mobile/tablet/desktop) and
  dark mode if adopted.
- Consistency review: no magic values outside tokens (`grep` for hex/scss custom
  props drift), no duplicated "near-design-system" components.
- Figma tasks: screenshot diff against the design before sign-off.

See `rules/ui/*`, `standards/accessibility/accessibility`,
skills `ui/frontend-design`, `ui/shadcn-blocks`, templates `ui/*`.
