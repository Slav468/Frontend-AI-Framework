---
name: Design Taste Frontend
description: Evaluates frontend design quality — visual hierarchy, spacing, typography, color usage, and component consistency. Helps develop design intuition and ensures UI decisions earn their complexity.
tier: extended
tags:
    - design
    - ui
    - typography
    - visual
    - evaluation
category: design
allowed-tools: [browser-use, cline]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
    - '**/*.{ts,tsx,jsx,js,css,scss,md,mdx}'
alwaysApply: false
anti-patterns:
    - 'Do NOT evaluate subjectively — use measurable criteria (contrast ratios, spacing scales, type scales).'
    - 'Do NOT skip accessibility — visual appeal without accessibility is incomplete design.'
    - 'Do NOT ignore component consistency — inconsistency signals design debt.'
examples:
    - label: 'Evaluate login page UI'
      input: 'Login page with CTA button, form fields, spacing'
      output: 'Report: hierarchy issues (CTA not prominent), inconsistent spacing (8px-20px), tight line height, low contrast'
---

# Design Taste Frontend

## Purpose

Evaluate frontend design quality using measurable criteria: visual hierarchy, spacing, typography, color usage, and component consistency.
Develops design intuition and ensures UI decisions earn their complexity.

## When To Use

- Reviewing a frontend design or UI implementation
- Onboarding to a project and learning design conventions
- Before a design review or handoff
- When you need to provide design feedback or improvements
- To develop your own design intuition

## Method

1. **Assess visual hierarchy** — Evaluate importance and placement of visual elements
2. **Assess spacing** — Check margins, padding, white space balance against spacing scale
3. **Assess typography** — Review font choices, sizes, line heights, readability against type scale
4. **Assess color usage** — Evaluate color contrast, palette consistency, visual appeal
5. **Assess component consistency** — Check that UI components follow established patterns

## Output Includes

- Visual hierarchy assessment (what's emphasized, what's secondary)
- Spacing and layout evaluation
- Typography review with readability score
- Color usage and contrast analysis
- Component consistency report
- Prioritized recommendations for improvements
- Specific action items to enhance the design

## Checkpoints

- Visual hierarchy is assessed with measurable criteria
- Spacing follows a consistent scale
- Typography meets readability standards (line height, contrast, size)
- Color contrast meets WCAG AA minimum
- Component patterns are consistent across the UI

## Done-when

- Visual hierarchy assessment is complete
- Spacing and layout evaluation is documented
- Typography review includes readability score
- Color usage and contrast analysis meets WCAG AA
- Component consistency report is delivered
- Prioritized improvement recommendations are provided

## See also

- `skills/design/web-design-guidelines.md` — Design guidelines
- `skills/design/frontend-design.md` — Frontend design creation
- `skills/ui/typography-review.md` — Typography review
- `skills/ui/accessibility-audit.md` — Color contrast and accessibility audit
