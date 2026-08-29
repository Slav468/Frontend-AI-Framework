# Design Tokens Rules

Tokens (colors, spacing, typography, radii, shadows) are the single source of truth for visual values.

## Usage

- Reference tokens via CSS variables or theme functions, never hard-coded hex/px values in components.
- New visual values (a new color, a new spacing step) get added as a token first, then consumed — not inlined ad hoc.
- A "temporary" hard-coded value in a component is how token sets rot; if truly unavoidable, mark it `TODO(token)` so it is greppable and owned.

## Variables with Fallbacks

- **Every token consumed via `var()` must include a fallback**: `var(--color-text, #1a1a1a)`, `var(--space-md, 1rem)`. The fallback is the safe default when the theme scope is missing or the custom property is undefined.
- **Fallbacks are valid values of the same type** — a color token's fallback is a real color, a spacing token's fallback is a real spacing value. Never `var(--color-text, initial)` unless that is genuinely the desired behavior.
- **Primitive tokens define the canonical fallback values** — semantic tokens reference primitives, and the primitive's value becomes the ultimate fallback chain: `var(--color-primary, var(--blue-500, #0066dd))`.
- **SCSS token variables use `!default`** so theme configs can override: `$blue-500: #0066dd !default;`. The `!default` value is the safe baseline.
- **Bridge SCSS → CSS with fallbacks**: when a SCSS variable feeds a custom property, the SCSS value becomes the CSS fallback: `color: var(--color-text, $color-text)`.

## Structure

- Separate primitive tokens (raw values: `blue-500`) from semantic tokens (`color-primary`, `color-danger`) that reference primitives.
- Components consume semantic tokens, not primitives directly, so themes can be swapped without touching component code.
- Name semantic tokens by role, not by value: `color-danger`, not `color-red` — the value may change, the role won't.
- Scales are finite: spacing steps (4/8/16…), type ramp, radii, shadows. A new value must fit the scale or extend it deliberately.

## Hygiene

- Prune dead tokens: a token with no consumers gets removed, not kept "for later" (check against the design tool export).
- When syncing from Figma, diff the token set instead of trusting it — exports drift, and silent overwrites of semantic values are a classic regression.
