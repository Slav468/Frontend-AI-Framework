# Figma-to-Code Rules

Translating design files into implementation faithfully.

## Fidelity

- Match spacing, typography, and color exactly against the design file/tokens — don't eyeball values.
- Check for and implement all interaction states the design specifies (hover, active, focus, disabled, error), not just the default state shown.

## Translating to Code

- Map design tokens (colors, spacing, type scale) to the codebase's existing tokens instead of hard-coding pulled values.
- Flag any design inconsistency (spacing that doesn't match the scale, a missing state) instead of silently 'fixing' or ignoring it.

## Responsiveness

- If only one breakpoint is designed, infer responsive behavior using the project's existing responsive patterns, and note the assumption.
