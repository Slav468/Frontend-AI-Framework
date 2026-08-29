# Theming Rules

Supporting light/dark or multi-brand themes without duplicating component styles.

## Approach

- Drive themes with CSS variables/semantic tokens that get redefined per theme, not duplicated component styles per theme.
- **Every `var()` must include a fallback** — `var(--color-text, #1a1a1a)`,
  `var(--space-md, 1rem)`. The fallback is the safe default when the theme
  scope is missing or the custom property is undefined.
- **SCSS token variables use `!default`** so theme configs can override them:
  `$color-primary: #0066dd !default;`.
- Store the active theme in a way that avoids a flash of the wrong theme on load (e.g. set before first paint).
- Theme switching is a single token-layer swap (`:root[data-theme="dark"] { … }`); components never branch on the theme name.
- Persist the user's explicit choice and fall back to `prefers-color-scheme` when unset; re-read the OS preference on `change` events.
- Set `color-scheme: light` / `dark` on the themed root so native widgets (scrollbars, inputs, dialogs) match the theme.

## Implementation

- Colors, shadows, borders and elevations change per theme; layout/spacing usually does not — do not re-define geometry per theme.
- Derived colors (hover states, overlays) must be computed from theme tokens so contrast holds in every theme, not hand-picked per theme.
- A new component that references a raw color instead of a semantic token breaks theming — treat that as a bug, not a style choice.

## Testing

- Every new component should be checked against all supported themes for contrast and legibility before merging.
- Prefer automated verification: assert WCAG AA contrast for token text/background pairs in tests instead of eyeballing per PR.
- Verify the no-flash path: with a non-default theme set, the first paint must already use it (check the theme bootstrap script/cookie).
