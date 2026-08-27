# Pixel-Perfect Implementation Rules

Achieving exact visual fidelity to a design spec.

## Process

- Compare implementation against the design at 100% zoom, checking spacing, alignment, and font rendering.
- Use exact values from the design/tokens for padding, margin, border-radius, and font-size — no rounding 'close enough'.

## Common Pitfalls

- Line-height and font-weight differences are the most common source of 'looks slightly off' — verify both explicitly.
- Check that icons/images are exported and sized at the correct resolution for the target display density.
