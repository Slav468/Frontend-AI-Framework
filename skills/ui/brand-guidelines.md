---
name: Brand Guidelines
description: Apply an official brand identity — exact colors, typography and visual rules — to artifacts. Use when brand colors, style guidelines or company design standards must be followed.
tier: extended
tags:
  - brand
  - branding
  - typography
  - colors
  - design
  - ui
category: ui
allowed-tools: [browser-use, cline]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
  - '**/*.{ts,tsx,jsx,js,css,scss,html,md,mdx}'
alwaysApply: false
anti-patterns:
  - 'Do NOT substitute brand colors with similar-looking alternatives — use
     the exact hex values from the specification.'
  - 'Do NOT mix brand fonts with non-brand fonts in the same artifact.'
  - 'Do NOT apply brand colors without checking contrast ratios — a wrong
     pairing fails WCAG even when every hex is correct.'
examples:
  - label: 'Apply a client brand to a landing page'
    input: 'Landing page needs the client brand styling'
    output: 'Exact brand palette and heading/body font pair applied
      consistently, contrast verified at WCAG AA'
---

# Brand Guidelines

## Purpose

Make an artifact faithfully carry a brand identity: exact colors, brand
typography with fallbacks, and the brand's visual rules — verified against
accessibility contrast, not just eyeballed.

## When To Use

- A brand specification must be applied to an artifact
- Visual output must match company design standards
- Typography must follow brand font specifications

## Method

1. **Get the specification in writing.** Exact hex values, font families with
   weights, and any visual rules — from the brand book or design tokens, not
   from screenshots.
2. **Apply colors exactly.** Text, backgrounds and accents use the specified
   values verbatim; accents cycle through the declared accent palette.
3. **Apply typography with fallbacks.** Brand heading font to headings, brand
   body font to body, system fallbacks declared in the font stack.
4. **Choose text color by background.** Light text on dark surfaces, dark on
   light — decided per surface, then contrast-checked.
5. **Verify contrast at WCAG AA** on every text/background pairing before
   delivering.

## Checkpoints

- [ ] Colors applied with exact hex values, no approximations
- [ ] Brand fonts applied with declared fallbacks; hierarchy preserved
- [ ] Accent usage follows the brand palette order
- [ ] Contrast verified at WCAG AA for all text pairings

## Done-when

- Every color and font in the artifact traces to the specification
- Contrast requirements met and checked
- The owner confirms the branding matches their standard

## See also

- `skills/ui/theme-factory.md` — preset themes when no brand spec exists
- `skills/ui/typography-review.md` — typography review
- `skills/scss/design-tokens.md` — encode the brand as tokens
