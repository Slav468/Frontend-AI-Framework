---
name: Design Tokens
description: Define and evolve the design token scale — colors, spacing, type, radii, motion — so values have one source of truth and themes stay swappable.
tier: core
tags:
  - scss
  - design-system
category: design-system
composes: [rules/*/design-system.yml]
requires: [rules/*/styling.yml]
anti-patterns:
  - Do NOT name tokens by appearance — `color-blue-500` dies at rebrand; use role-based names like `color-action-primary`
  - Do NOT skip the scale — ad-hoc values break token coherence; use stepped scales for spacing, radii, and type
  - Do NOT register tokens in multiple places — the tokens file is the single source; components must read tokens only
  - Do NOT forget fallbacks — every `var()` must include a fallback for when the theme scope is missing
  - Do NOT consume raw values in component code — only semantic tokens are consumable; raw palette values must be excluded
---