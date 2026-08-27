# Theming Rules

Supporting light/dark or multi-brand themes.

## Approach

- Drive themes with CSS variables/semantic tokens that get redefined per theme, not duplicated component styles per theme.
- Store the active theme in a way that avoids a flash of the wrong theme on load (e.g. set before first paint).

## Testing

- Every new component should be checked against all supported themes for contrast and legibility before merging.
