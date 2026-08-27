# Example: Design System

Reference pattern for a shared component library.

## Suggested Structure

- `components/<Component>/Component.tsx`, `Component.stories.tsx` (if Storybook is used), `Component.test.tsx`.
- `tokens/` — design tokens (colors, spacing, typography) as the single source of truth.

## Key Patterns to Follow

- Every component supports all standard variants/states from the start (`skills/ui/design-system-component.md`).
- Accessibility is non-negotiable here — this code is reused everywhere.
- Components consume semantic tokens, never hard-coded values, so theming works automatically (`rules/styling/theming.md`).

## Related

- See `workflows/feature-development.md` and the relevant `skills/` files for step-by-step guidance when building this.
