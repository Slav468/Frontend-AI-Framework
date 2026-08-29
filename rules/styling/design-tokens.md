# Design Tokens Rules

Tokens (colors, spacing, typography, radii, shadows) are the single source of truth for visual values.

## Usage

- Reference tokens via CSS variables or theme functions, never hard-coded hex/px values in components.
- New visual values (a new color, a new spacing step) get added as a token first, then consumed — not inlined ad hoc.
- A "temporary" hard-coded value in a component is how token sets rot; if truly unavoidable, mark it `TODO(token)` so it is greppable and owned.

## Structure

- Separate primitive tokens (raw values: `blue-500`) from semantic tokens (`color-primary`, `color-danger`) that reference primitives.
- Components consume semantic tokens, not primitives directly, so themes can be swapped without touching component code.
- Name semantic tokens by role, not by value: `color-danger`, not `color-red` — the value may change, the role won't.
- Scales are finite: spacing steps (4/8/16…), type ramp, radii, shadows. A new value must fit the scale or extend it deliberately.

## Hygiene

- Prune dead tokens: a token with no consumers gets removed, not kept "for later" (check against the design tool export).
- When syncing from Figma, diff the token set instead of trusting it — exports drift, and silent overwrites of semantic values are a classic regression.
