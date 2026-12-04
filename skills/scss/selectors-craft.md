---
name: Selectors Craft
description: CSS selector mastery — combinators, attribute/pseudo-class/pseudo-element tools and their right (and wrong) uses.
tier: extended
tags:
  - css
  - scss
---

# Selectors Craft

Selectors are the query language of the DOM. The craft is choosing the most
*intention-revealing* selector — the cheapest one that states exactly which
elements you mean, and nothing else.

## When To Use

- Styling states/variations without extra markup, writing maintainable rules
  that survive DOM refactors, or simplifying a selector soup in review.

## The toolbox, by intent

- **Structural**: descendant (space) is default; child (`>`) when nesting
  depth is a contract; siblings (`+` adjacent, `~` general) for "respond to
  previous element" — e.g. `input:checked + label`. Chains of `>` encode
  structure assumptions that break on markup change — cap at 2 levels.
- **Attribute**: `[data-state="open"]`, `[href^="http"]:not([href*="mydomain"])`,
  `[type="email"]` — great for state and third-party markup where you can't
  add classes. `[class*="btn-"]` is a smell (substring coupling to naming);
  prefer explicit tokens.
- **Pseudo-classes (state)**: `:hover/:focus-visible/:active` interaction;
  `:checked/:disabled/:required` form state (enables CSS-only form feedback —
  pair with `skills/forms/patterns`); `:nth-child(-n+3)` position (rarely the
  right tool — data-driven styling beats position-based); `:is()`/
  `:where()` to de-duplicate lists — `:where()` specifically for
  **zero-specificity** defaults overridable by anything.
- **Pseudo-elements (sub-part rendering)**: `::before/::after` decorative
  layers and counters (content must come from CSS variables/attrs, never
  user data); `::placeholder`, `::selection`, `::marker` polish. Decorative
  pseudo-elements need `aria-hidden="true"`-equivalent semantics — they are
  invisible to a11y tree by design; never put *meaningful* text in them.
- **`:has()`** — parent/select-ancestor: `.card:has(img)` — the modern
  escape from JS-for-styling. Powerful and expensive: one per rule, scoped
  to a component subtree (`skills/scss/modern-css`).

## Specificity discipline

- Keep every rule ≤ 0-2-0 where possible; IDs and `!important` are escape
  hatches for third-party overrides, not architecture
  (`skills/scss/reduce-specificity` owns the ladder).
- `:where()` for theme defaults, `:is()` for grouping equal-specificity
  targets — knowing the difference prevents "why doesn't my override apply".
- Data-attribute selectors (`[data-variant=]`) beat modifier-class chains for
  state variants in component styles — they state *state*, not decoration.

## Rules

- Position/structure-based selectors (`nth-child` chains, deep descendants)
  justify why markup order is a contract.
- No meaningful content in `::before/::after` `content`.
- Selector intent stated: a reviewer can tell *which elements* and *why*
  from the selector alone.

## Checkpoints

- Specificity within budget; `:where()` used for defaults, `:is()` for
  grouping.
- `:has()` scoped and single; attribute substring selectors justified.
- Pseudo-element content decorative-only.

## Done-when

- Rules express intent with the minimal structural assumptions, specificity
  stays predictable across the codebase, and state styling leans on
  pseudo-classes/attributes instead of JS class toggling.

Source material: [Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru) (MIT), adapted.
