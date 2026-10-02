# Design Tokens Rules

Tokens (colors, spacing, typography, radii, shadows) are the single source of truth for visual values.

## Usage

- Reference tokens via CSS variables or theme functions, never hard-coded hex/px values in components.
- New visual values (a new color, a new spacing step) get added as a token first, then consumed — not inlined ad hoc.
- A "temporary" hard-coded value in a component is how token sets rot; if truly unavoidable, mark it `TODO(token)` so it is greppable and owned.

## Variables with Fallbacks

- **Every token consumed via `var()` must include a fallback**: `var(--color-text, #1a1a1a)`, `var(--space-md, 1rem)`. The fallback is the safe default when the theme
  scope is missing or the custom property is undefined.
- **Fallbacks are valid values of the same type** — a color token's fallback is a real color, a spacing token's fallback is a real spacing value. Never `var(--color-text,
  initial)` unless that is genuinely the desired behavior.
- **Primitive tokens define the canonical fallback values** — semantic tokens reference primitives, and the primitive's value becomes the ultimate fallback chain:
  `var(--color-primary, var(--blue-500, #0066dd))`.
- **SCSS token variables use `!default`** so theme configs can override: `$blue-500: #0066dd !default;`. The `!default` value is the safe baseline.
- **Bridge SCSS → CSS with fallbacks**: when a SCSS variable feeds a custom property, the SCSS value becomes the CSS fallback: `color: var(--color-text, $color-text)`.

## Architecture (3 Layers)

1. **Primitive tokens** — raw, context-free values (e.g. `blue-500 = #0066dd`, `space-lg = 1rem`). The canonical source for hex/px values. Never referenced by components
  directly.

2. **Semantic tokens (alias layer)** — map primitives to roles (e.g. `--color-primary = blue-500`, `--space-card-padding = space-lg`). These are usually CSS custom
  properties for runtime theming capability.

3. **Component tokens** — per-component overrides (e.g. `--button-padding-y`). Components reference semantic tokens, never primitives, enabling theme swaps without
  touching component code.

- Name semantic tokens by role, not by value: `color-danger`, not `color-red` — the value may change, the role won't.
- Scales are finite: spacing steps (4/8/16…), type ramp, radii, shadows. A new value must fit the scale or extend it deliberately.

## Cascade Layers for Tokens

- Declare token definitions in the earliest layer so later layers override
  deliberately: `@layer tokens, base, components, utilities;`.
- Tokens (CSS custom properties on `:root`/theme scopes) live in `tokens`
  layer; component styles override via their own layer, never by out-
  specificifying the token layer.
- Theme switching = swapping custom property values inside the `tokens`
  layer — no component-file edits, no `!important` escalation.

```css
@layer tokens, base, components, utilities;

@layer tokens {
  :root {
    --color-primary: #0066dd;
    --color-background: #ffffff;
  }
  [data-theme='dark'] {
    --color-primary: #66aaff;
    --color-background: #1a1a1a;
  }
}
```

- Components consume tokens with fallbacks (`var(--x, <fallback>)`); the
  `tokens` layer simply never redefines a fallback chain in component scope.

## Hygiene

- Prune dead tokens: a token with no consumers gets removed, not kept "for later" (check against the design tool export).
- When syncing from Figma, diff the token set instead of trusting it — exports drift, and silent overwrites of semantic values are a classic regression.
