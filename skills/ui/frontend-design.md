---
name: Frontend Design
description: Create deliberate, distinctive visual design that does not read as templated "AI slop". Choose an aesthetic direction, palette, typography and a signature element before writing code. Useful when building new UI or reshaping an existing page.
tags:
  - ui
  - design
  - visual
  - colors
  - typography
  - layout
tier: core
category: ui
allowed-tools: [browser-use, cline]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
  - '**/*.{ts,tsx,jsx,js,css,scss,md,mdx}'
alwaysApply: false
anti-patterns:
  - 'Do NOT use generic "AI slop" aesthetics — purple gradients, centered-only layouts, uniform rounded corners, Inter-only typography.'
  - 'Do NOT skip design tokens — hardcoded colors/fonts cause drift.'
  - 'Do NOT ignore responsive behavior — design must work at all breakpoints.'
examples:
  - label: 'Landing page for coffee shop'
    input: 'Warm palette, readable typography, grid layout'
    output: 'Complete landing page: header, hero, features, testimonials, footer with CSS variables and responsive grid'
---

# Frontend Design

## Purpose

Act as the design lead whose output could not be mistaken for a generic template.
Before writing code, make an opinionated, brief-specific choice about aesthetic
direction, palette, typography, layout and ONE signature element — then build
everything from it.

## When To Use

Use when building new UI, a landing page, or reshaping an existing page where
visual distinctiveness matters.

## Workflow

1. Ground in the subject. If the brief does not pin the product, pin it: concrete
   subject, audience, and the page's single job. State your choice.
2. Choose an aesthetic direction (pick one and commit):
   editorial · brutalist · retro-futuristic · luxury · playful · minimal · neumorphic.
   Avoid the three "AI slop" defaults: (a) cream background + serif + terracotta;
   (b) near-black + single acid accent; (c) newspaper hairline layout — unless the
   brief genuinely calls for them.
3. Build a short design plan BEFORE code:

- **Palette** — 4–6 named hex values;
- **Type** — 2+ roles: a characterful display face (used with restraint),
  a complementary body face, a utility face for captions/data;
- **Layout** — 1-sentence concept + ASCII wireframes to compare ideas;
- **Signature** — the ONE unique element the page is remembered by.

4. Review the plan against the brief: if any part reads like the generic default,
   revise it and say what/why.
5. Build, following the plan; derive every color/type/spacing decision from it.

## Anti-slop Checks

- **No excessive centering + purple gradients + uniform rounded corners + Inter.**
- Spend boldness in ONE place; keep the rest quiet. Remove one "accessory"
  (Chanel rule) before finishing.
- Motion is deliberate and orchestrated, not scattered. Reduce when possible.
- Match complexity to the vision: maximalist needs elaborate execution; minimal
  needs precision in spacing/type/detail.

## Writing (copy)

- Words are design material, not decoration. Name things by what people control
  ("Manage notifications", not "webhook config").
- Active voice, sentence case, plain verbs. A control says what happens
  ("Save changes", not "Submit").
- Keep the same action name through a flow (button "Publish" → toast "Published").
- Errors explain what went wrong and how to fix, in the interface's voice;
  never vague, never apologetic. Empty states invite action.

## Engineering guardrails

- Mind CSS selector specificity (avoid `.section` vs `.cta` type selectors
  cancelling paddings/margins).
- Build to a quality floor: responsive to mobile, visible keyboard focus,
  `prefers-reduced-motion` respected.
- Critique as you build (screenshot if supported); iterate in thinking.

## Checkpoints

- Aesthetic direction, palette, type roles, layout concept and ONE signature
  element written down before code — none read as the generic defaults.
- Copy names user outcomes, keeps action names stable through flows, and
  errors/empty states carry their weight.
- Responsive, keyboard-operable, `prefers-reduced-motion` respected.
- Color palette is distinctive and documented with hex values.
- Typography hierarchy is established (headings, body, captions).
- Layout uses semantic HTML and responsive grid.
- Code uses CSS variables, not hardcoded values.
- Responsive behavior verified at all breakpoints (320/768/1024/1440).
- Accessibility: contrast, focus, keyboard navigation.

## See also

- `skills/design/design-taste-frontend.md` — Design evaluation
- `skills/design/web-design-guidelines.md` — Design guidelines
- `skills/scss/tailwind-theme-builder.md` — Token-driven theming

## Done-when

- The built page matches the written plan (every color/type/spacing derives
  from it), one deliberate bold element carries the personality, a screenshot
  could not be mistaken for a template, and the quality floor (mobile,
  focus, reduced motion) holds.

## Constraints

- Follow project design tokens when they exist; only deviate deliberately.
- Do not add illustration/font assets without need; prefer system+hooks.
- Respect accessibility rules (contrast, focus, semantics) from `rules/ui/*`.
