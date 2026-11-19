---
name: Theme Factory
description: Apply a consistent color-and-typography theme to an artifact — pick a preset or generate a custom theme on the fly, then verify contrast. Use when a deck, doc, report or landing page needs one coherent visual identity.
tier: extended
tags:
  - theme
  - styling
  - design
  - ui
  - color
  - typography
category: ui
allowed-tools: [browser-use, cline]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
  - '**/*.{ts,tsx,jsx,js,css,scss,html,md,mdx}'
alwaysApply: false
anti-patterns:
  - 'Do NOT mix themes within one artifact — one theme, applied everywhere.'
  - 'Do NOT copy theme colors inline by hand — route them through design
     tokens so a retheme is a token swap.'
  - 'Do NOT skip the contrast check after applying — a pretty palette that
     fails WCAG is a bug, not a style.'
examples:
  - label: 'Theme a slide deck'
    input: 'Deck needs a coherent professional identity'
    output: 'One palette and font pair applied across every slide, contrast
      verified at WCAG AA'
---

# Theme Factory

## Purpose

Give an artifact one coherent visual identity: a curated or custom theme —
color palette plus heading/body font pairing — applied consistently and
verified for readability.

## When To Use

- Styling slide decks, docs, reports or landing pages
- A consistent identity must span a whole artifact
- No brand spec exists (see `skills/ui/brand-guidelines.md` when one does)
- The presets do not fit and a custom theme is needed

## Method

1. **Offer the options.** Present available preset themes so the choice is
   visual, not from memory.
2. **Get an explicit pick.** Apply only after the user confirms the theme.
3. **Apply from the specification.** Colors as exact hex codes, fonts as the
   declared heading/body pairing — consistently across every element of the
   artifact.
4. **Verify contrast and readability** on every text/background pairing
   after application, not before.
5. **Generate custom when nothing fits.** Build a palette with deliberate
   color relationships, name it descriptively, apply it the same way.

## Checkpoints

- [ ] One theme applied across the entire artifact
- [ ] Colors and fonts taken from the theme specification verbatim
- [ ] Contrast verified at WCAG AA after application
- [ ] Custom themes (if any) named and recorded

## Done-when

- The whole artifact carries one visual identity
- Readability confirmed on all backgrounds
- The user has confirmed the theme choice

## See also

- `skills/ui/brand-guidelines.md` — when a real brand spec exists
- `skills/scss/tailwind-theme-builder.md` — token-driven Tailwind theming
- `skills/scss/design-tokens.md` — the token system themes map to
