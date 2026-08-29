# Animation Rules

Motion design conventions: feedback and continuity, never decoration for its own sake.

## Principles

- Animate for feedback and continuity (state changes, transitions between views), not decoration for its own sake.
- Keep durations short (150-300ms for micro-interactions); longer only for deliberate, rare transitions.
- One motion language: consistent easing (entrances `ease-out`, exits `ease-in`) and a small duration scale — not a different curve per component.

## Performance

- Animate `transform` and `opacity` — avoid animating `width`/`height`/`top`/`left` which trigger layout.
- Scroll-linked motion goes through `requestAnimationFrame` (or CSS scroll-driven animations), never direct scroll handlers.
- Blur/`filter` and large soft shadows are GPU-expensive — use sparingly and never on long scrolling lists.
- Entrance animations must not block interaction: content is usable even if the animation is still running.

## Accessibility

- Respect `prefers-reduced-motion` and provide a reduced/no-motion fallback.
- Nothing critical is communicated only by motion: state changes also carry non-motion cues (text, color, icon).
