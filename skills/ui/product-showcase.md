---
name: Product Showcase
description:
    Structure a page/screen that presents a product (landing, dashboard intro, pricing, feature highlight) with clear hierarchy, a distinctive hero, and
    conversion/review states. Works with frontend-design for visual distinctiveness.
tags:
    - ui
tier: extended
---

# Product Showcase

Present a product clearly: hero that states value, digestible structure,
proof/social, and clear calls to action — with deliberate, non-templated
visual direction.

## When To Use

- Building or reshaping a landing page, pricing section, feature highlight,
  or dashboard intro whose job is to sell/explain a product.
- A review says the page reads generic, buries the value, or has no clear
  next step.

## Structure (typical)

1. **Hero / thesis** — the clearest statement of value; distinctive opener
   (headline, image, live demo, interactive moment).
2. **Why it differs** — differentiators/tour point in product language.
3. **Proof / trust** — testimonials, metrics, logos, "as seen in".
4. **Pricing / plans** (if applicable).
5. **Call to action** — one next step, repeated where truthful.
6. **Footer / support** — legal, docs, contact.

## Guidance

- Copy: name features by user-benefit ("Automate billing", not "webhook
  config"); active voice; one job per element.
- States: loading / empty / error / success for dynamic sections.
- Visual: apply `frontend-design` — one signature element, deliberate
  type/palette, no generic "AI slop" defaults.
- Responsive: mobile-first; hero readable without JS/reduced motion.

## Checkpoints

- Hero states the value in the user's language within the first viewport.
- Every section earns its place against the page's single job; one primary
  CTA, repeated only where truthful.
- Dynamic sections have loading/empty/error/success states designed.
- A11y (contrast, semantics, focus) and SEO basics (title/meta) present.

## Done-when

- A first-time visitor can answer "what is this, why is it different, what do
  I do next" from the first two screens alone, on mobile width and with
  reduced motion — and no claim on the page exceeds confirmed capabilities.

## Guardrails

- Don't invent product capabilities (verify claims against confirmed context) —
  see context-truthfulness.
- Don't over-embellish; quality floor over decoration.
- Keep a11y (contrast, semantics, focus) and SEO basics (title/meta) in mark.
