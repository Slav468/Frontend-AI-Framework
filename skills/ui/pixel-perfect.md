---
name: Pixel Perfect
description: Match a design mock precisely — measurements, tokens, alignment rhythm — while knowing the few places where the browser legitimately diverges from the
picture.
tags:
  - ui
tier: extended
---

# Pixel Perfect

"Close to the mock" ships bugs: 2px off everywhere reads as sloppy. But
pixel-perfect is a discipline of measurement and honest deviation, not
screenshot religion.

## When To Use

- Implementing from a Figma design where fidelity is the acceptance bar
  (pair with `ui/figma-to-code` for extraction).

## Method

1. **Measure, don't eyeball**: devtools overlay vs the design at 1:1 —
   spacing, sizes, line-heights. Extract values from Figma inspect; if a
   value repeats, it's a token — map to the token scale
   (`scss/design-tokens`), don't hard-code the mock's raw numbers when the
   project has a scale.
2. **Grid and rhythm first**: check the mock's spacing rhythm (4/8-based?)
   and container widths; one wrong base unit propagates to every section.
   Fix the rhythm before polishing corners.
3. **Typography precisely**: font-size/line-height/weight/letter-spacing
   from the design; line-length (max-width in ch) as designed — text
   rendering differs across platforms, spacing shouldn't.
4. **Legitimate deviations, noted**: real text longer than the mock's
   lorem, focus/hover states the mock doesn't show, zoom/accessibility
   scaling, and cross-browser font metrics. These get implemented per
   rules (`ui/interaction-states`), and flagged in the PR rather than
   silently approximated.
5. **Verify at states and widths**: the mock shows one happy path — check
   hover/focus/loading/empty and the responsive breakpoints against the
   design's specs or documented extrapolation.
6. **Compare systematically**: side-by-side screenshot at the design's
   breakpoint; walk section by section with the design open, not from
   memory.

## Checkpoints

- Values measured from the design and mapped to tokens; rhythm verified.
- All interaction states + breakpoints addressed; deviations explicitly
  listed in the PR.

## Done-when

- Section-by-section comparison at the design's viewport matches, states
  beyond the mock are designed per conventions, and every deviation is a
  recorded decision, not an accident.
