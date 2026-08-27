# Animation Rules

Motion design conventions.

## Principles

- Animate for feedback and continuity (state changes, transitions between views), not decoration for its own sake.
- Keep durations short (150-300ms for micro-interactions); longer only for deliberate, rare transitions.

## Performance

- Animate `transform` and `opacity` — avoid animating `width`/`height`/`top`/`left` which trigger layout.
- Respect `prefers-reduced-motion` and provide a reduced/no-motion fallback.

## Implementation

- Use CSS transitions/animations for simple state changes; reach for a JS animation library only when sequencing/physics are genuinely needed.
