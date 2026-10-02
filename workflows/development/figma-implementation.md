---
name: Figma Implementation
type: workflow
category: development
---

# Figma Implementation

## When to use

- Translating a design file (Figma) into code with high fidelity.

## Category specifics

- Read the design like a spec: exact spacing, typography, colors, radii —
  no eyeballing. Extract tokens instead of hard-coded values
  (`skills/ui/figma-to-code.md`).
- Map design values onto the project's existing tokens/scale; flag mismatches
  rather than silently "fixing" them.
- Implement every specified interaction state, not just the default frame.
- When only one breakpoint is designed, follow the project's responsive
  patterns and note the assumption.

## Done-when

- The result matches the design at 100% zoom (spacing, type, color), states
  exist, tokens are used — and deviations are written down, not silent.
