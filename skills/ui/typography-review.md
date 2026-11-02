---
name: Typography Review
description: Audit text presentation — type scale conformance, line length and height, hierarchy, truncation — so text is readable and hierarchy legible at every size.
tags:
    - ui
tier: extended
---

# Typography Review

Most of the UI is text. Typography review checks the type system is
conformed to and that text survives real content — the long title, the
translated string, the cramped viewport.

## When To Use

- Reviewing text-heavy changesets, or hierarchy/readability complaints.

## What to check

- **Scale conformance**: font sizes/weights/line-heights from the type
  scale (`scss/design-tokens`); one-off sizes are findings. Weights limited
  to the scale (a random 550 breaks loading of that font face if not
  shipped).
- **Hierarchy legible**: at arm's length, headings vs body vs captions are
  distinguishable by more than size alone (weight/color/spacing) — and no
  skipped levels in the document outline (h1→h3 is an a11y bug).
- **Measure (line length)**: body text ~45–75 characters per line
  (`max-width` in `ch`); full-bleed paragraphs are the classic readability
  bug.
- **Line-height and rhythm**: body ≥1.5; headings tighter but not
  colliding; `text-wrap: balance/pretty` for headings/paragraphs where
  supported.
- **Truncation as a decision**: `text-overflow: ellipsis` needs
  `min-width: 0` in flex/grid to work at all, a `title`/tooltip for the
  full value, and a line-count rule (1 line? 2?) — silent truncation of
  user-critical data (names, amounts) is a finding.
- **Real-content stress**: longest realistic strings, CJK/RTL if
  localized, all-caps letter-spacing, numbers in tables (`tabular-nums`
  for alignment).
- **Minimum sizes**: no body text below ~12px equivalents; user font-size
  settings respected (no px-locked text that ignores zoom — use rem).

## Report format

- `file:line` — issue → scale value or CSS fix — the readability
  consequence.

## Checkpoints

- Type values from the scale; measure within range; truncation deliberate
  and discoverable.
- Stress-tested with longest content and rem-based scaling.

## Done-when

- Text in the audited scope conforms to the scale, survives the
  longest-content pass, and hierarchy reads correctly at body sizes.
