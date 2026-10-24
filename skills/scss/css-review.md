---
name: Review CSS and SCSS
description: Gate style changes on tokens, specificity, responsive discipline, and variable safety before they merge.
tier: core
tags:
  - scss
category: styling
composes: [rules/*/styling.yml]
requires: [rules/*/css.yml]
anti-patterns:
  - Do NOT use literals duplicating tokens — repeated colors/spacing/radii must reference the token system
  - Do NOT exceed specificity budget of 3 — nesting deeper than 3 levels or using `!important` signals decay
  - Do NOT ignore responsive discipline — ad-hoc pixel media queries break the mobile-first system
  - Do NOT skip variable fallbacks — every `var()` must carry a fallback (`var(--x, <value>)`)
  - Do NOT leave orphaned styles — every changed rule must be scoped to its component hook
---