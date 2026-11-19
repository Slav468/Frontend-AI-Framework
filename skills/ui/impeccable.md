---
name: impeccable
description: Impeccable UI craft — obsessive attention to detail: pixel-perfect alignment, micro-interaction polish, consistent spacing, and zero visual regressions.
tier: extended
source: unknown
license: unknown - verify
modified: 2026-10-31
tags: [ui, craft, polish, detail, quality, perfectionism]
categories: [ui, design, quality]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
  - '**/*.{ts,tsx,jsx,js,css,scss}'
alwaysApply: false
anti-patterns:
  - "Do NOT ship with misaligned elements — even 1px matters."
  - "Do NOT ignore hover/focus/active states — they're not optional."
  - "Do NOT use arbitrary values — everything derives from design tokens."
examples:
  - label: "Polish a button component"
    input: "Basic button with default styles"
    output: "Consistent padding (token-based), focus-visible ring, hover transition (150ms), active scale (0.98), disabled state with cursor-not-allowed, loading spinner state"
---

# Impeccable UI Craft

## Purpose

Elevate UI implementation from "functional" to "impeccable" — obsessive attention to detail that distinguishes
professional craft from amateur work. Every pixel, transition, and state is intentional.

## When To Use

- Production UI where quality reflects on brand
- Design system components
- High-visibility surfaces (marketing, onboarding, checkout)
- When "good enough" isn't sufficient

## The Impeccable Standard

### Spacing & Alignment

- **Zero arbitrary values** — Every measurement derives from design tokens
- **Pixel-perfect** — No half-pixel offsets, no visual drift
- **Optical alignment** — Sometimes mathematical center ≠ visual center
- **Consistent rhythm** — Vertical rhythm, horizontal rhythm, modular scale

### Interactive States (All Required)

| State    | Requirements                                                         |
| -------- | -------------------------------------------------------------------- |
| Default  | Base appearance, accessible contrast                                 |
| Hover    | Clear affordance, smooth transition (150-200ms)                      |
| Focus    | Visible ring (WCAG 2.4.7), never `outline: none` without replacement |
| Active   | Pressed feedback (scale 0.98, color shift)                           |
| Disabled | Muted appearance, `cursor: not-allowed`, `aria-disabled`             |
| Loading  | Spinner/skeleton, maintains dimensions, `aria-busy`                  |

### Motion & Transitions

- **Purposeful** — Every animation communicates state change
- **Respectful** — `prefers-reduced-motion` honored
- **Performant** — Transform/opacity only, 60fps guaranteed
- **Orchestrated** — Staggered, not simultaneous; entrance before interaction

### Typography

- **Type scale** — Consistent heading/body ratios from tokens
- **Line height** — Unitless, appropriate for measure
- **Letter spacing** — Tight for headlines, normal for body
- **Font loading** — `font-display: swap`, preload critical fonts

### Edge Cases Handled

- Long content (truncation, wrapping, scrolling)
- Empty states (illustration + action + explanation)
- Error states (inline + toast, recoverable actions)
- RTL support (logical properties, not physical)
- Dark mode (semantic tokens, not hardcoded colors)

## Quality Gates

Run the project's **own** gates — script names differ per stack, so read
`package.json` first instead of assuming:

- **Visual regression** — screenshot suites (Playwright snapshots, Storybook
  tests, or whatever the project uses) on the changed components
- **Accessibility** — axe-core scan or the project's a11y suite on every
  touched state
- **Design tokens** — if the project lints tokens (Stylelint rules, custom
  lint), run that; otherwise verify by grep that no raw colors/hardcoded
  values escaped the token layer
- **Bundle size** — only when the project tracks it (size-limit or similar);
  on untracked projects, note the delta in the report instead

## Review Checklist

- [ ] All interactive states implemented and tested
- [ ] Spacing derives from tokens (no magic numbers)
- [ ] Transitions respect `prefers-reduced-motion`
- [ ] Focus visible and styled (not browser default only)
- [ ] Works at 125%, 150%, 200% zoom
- [ ] Works in dark mode
- [ ] Works RTL
- [ ] No layout shift on load (CLS = 0)
- [ ] Component passes visual regression tests

## Anti-patterns

- Do NOT ship with misaligned elements — even 1px matters
- Do NOT ignore hover/focus/active states — they're not optional
- Do NOT use arbitrary values — everything derives from design tokens
- Do NOT animate layout properties (width, height, top, left) — use transform
- Do NOT forget loading/skeleton states for async content

## Checkpoints

- [ ] All interactive states are implemented (hover, focus, active, disabled)
- [ ] Spacing uses design tokens, not hardcoded magic numbers
- [ ] Transitions respect `prefers-reduced-motion`
- [ ] Color contrast meets WCAG 2.1 AA minimum
- [ ] Keyboard navigation is complete and correct
- [ ] Dark mode and RTL layouts are tested

## Done-when

- Component passes visual regression tests
- WCAG 2.1 AA compliance verified
- Works in all supported browsers
- Dark mode and RTL variants are ready

## Combines With

- `ui/design-system-component` for component library standards
- `ui/spacing-review` for spacing audit
- `ui/typography-review` for typography audit
- `performance/measurement` for animation performance
- `accessibility/implementation` for a11y compliance
