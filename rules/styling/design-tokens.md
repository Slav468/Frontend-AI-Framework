# Design Tokens Rules

Using tokens (colors, spacing, typography, radii, shadows) as the single source of truth for visual values.

## Usage

- Reference tokens via CSS variables or theme functions, never hard-coded hex/px values in components.
- New visual values (a new color, a new spacing step) get added as a token first, then consumed — not inlined ad hoc.

## Structure

- Separate primitive tokens (raw values: `blue-500`) from semantic tokens (`color-primary`, `color-danger`) that reference primitives.
- Components consume semantic tokens, not primitives directly, so themes can be swapped without touching component code.
