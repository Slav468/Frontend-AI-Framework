---
name: copywriting
description: Write persuasive, conversion-focused marketing copy for landing pages, homepages, pricing and feature pages — benefits-led, specific, in the customer's language, with a page structure framework and CTA copy rules.
tier: extended
tags:
  - marketing
  - copywriting
  - conversion
  - content
category: marketing
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/markdown.yml]
globs:
  - '**/*.{md,txt,tsx,jsx,html,css,scss}'
alwaysApply: false
anti-patterns:
  - "Do NOT sacrifice clarity for cleverness — a line the reader must decode is a line that loses the conversion; clear copy is associated with +81% conversions."
  - "Do NOT lead with features — features are what it does, benefits are what it means for the customer; sell the transformation."
  - "Do NOT write vague filler ('streamline', 'optimize', 'innovative') — use specifics: 'Cut your weekly reporting from 4 hours to 15 minutes'."
  - "Do NOT fabricate statistics or testimonials — invented proof erodes trust and creates legal liability."
examples:
  - label: 'Landing page rewrite'
    input: 'Our API platform helps developers integrate payments'
    output: "Headline: 'Accept payments in minutes, not months.' Subheadline: 'The developer-friendly payment API with built-in fraud protection.' CTA: 'Start accepting payments →' — with 2–3 headline alternatives and rationale."
---

# Copywriting

Conversion copy that is clear, compelling, and drives one action per page.
Check `context/product-marketing.md` first when it exists — positioning, ICP,
objections, and verbatim customer language live there; do not re-interview the
user for what the context document already answers.

## When To Use

- Writing or rewriting homepage, landing page, pricing, feature, about, or
  product page copy.
- Drafting ad copy, hero sections, taglines, or subheadlines.
- Turning feature lists into benefit-led narratives.
- Producing headline and CTA alternatives with rationale for A/B testing.

## When NOT To Use

- Polishing an existing draft line by line — use
  `skills/marketing/copy-editing.md` after your draft.
- The offer underneath the copy (bonuses, guarantees, value framing) — see
  `skills/marketing/pricing.md` and the offers material in
  `context/product-marketing.md`.
- Popup and modal copy — use `skills/marketing/popups.md`.
- SEO content optimization — use `skills/seo/content.md`.

## Method

1. **Gather context before writing:** page type and its ONE primary action; who
   the ideal customer is and what problem they describe in their own words;
   what makes the product different and what proof exists (numbers, testimonials);
   where traffic comes from and what visitors already know on arrival.
2. **Apply the core principles:**

   - Clarity over cleverness — "Use" not "utilize", "help" not "facilitate".
   - Specificity over vagueness — numbers and timeframes beat adjectives.
   - Customer language over company language — mirror voice-of-customer from
     reviews, interviews, and support tickets.
   - One idea per section — each section advances one argument down the page.
   - Active voice, confident tone: remove "almost", "very", "really".

3. **Structure the page as a transformation:** current discomfort → better
   vision → path to action. Run every headline through the "Now you can" test.
4. **Build the above-the-fold block:**

   | Element    | Rule                                                            |
   | ---------- | --------------------------------------------------------------- |
   | Headline   | Core value, specific, < 8 words; use proven formulas             |
   | Subheadline | Expands with specificity, 1–2 sentences max                     |
   | Primary CTA | Communicates what they get: "Start Free Trial" > "Sign Up"      |

   Headline formulas: "{Achieve outcome} without {pain point}"; "The {category}
   for {audience}"; "Never {unpleasant event} again"; "{Question naming the pain}".
5. **Lay out core sections in order:** social proof (logos, stats) → problem/pain
   → solution/benefits (3–5 key benefits) → how it works (3–4 steps) → objection
   handling (FAQ, comparisons, guarantees) → final CTA with risk reversal.
6. **Write CTAs with the formula** [Action Verb] + [What They Get] + [Qualifier]:
   "Start My Free Trial", "Get the Complete Checklist", "See Pricing for My Team".
   Weak set to avoid: Submit, Sign Up, Learn More, Click Here, Get Started.
7. **Tune per page type.** Homepage: broadest value prop, paths for both
   ready-to-buy and researching visitors. Landing page: message match with the
   traffic source, single CTA, complete argument on one page. Pricing page: make
   the recommended plan obvious, defuse "which is right for me?" anxiety. Feature
   page: feature → benefit → outcome with use cases. About page: why you exist,
   still ending in a CTA.
8. **Deliver with annotations and alternatives:** copy organized by section, the
   principle behind each key choice, 2–3 headline/CTA options with rationale, and
   meta title + description where relevant. For thorough line review afterwards,
   use `skills/marketing/copy-editing.md`.

## Checkpoints

- [ ] `context/product-marketing.md` checked (or noted as absent) before writing.
- [ ] ONE primary action defined for the page.
- [ ] Benefits lead; features support the argument.
- [ ] Specifics present — numbers, timeframes, concrete outcomes.
- [ ] Customer's own language used; no jargon, buzzwords, exclamation points.
- [ ] Headline passes the "Now you can" test and matches traffic-source messaging.
- [ ] CTA follows the action-verb + what-they-get formula.
- [ ] Top 3–5 objections addressed (FAQ, guarantee, comparison, process transparency).
- [ ] Social proof near CTAs and after benefit claims.
- [ ] 2–3 alternatives delivered for headlines and CTAs.

## Done-when

- Page copy is delivered by section with headline, subheadline, CTAs, and body
  copy — benefit-led, specific, and in the customer's language.
- Alternatives with rationale exist for the key convertible elements, ready to
  test via `skills/marketing/ab-testing.md`.
- Objections are handled on the page rather than left for the reader to wonder.

## See also

- `skills/marketing/copy-editing.md` — line-by-line polish after the draft.
- `skills/marketing/cro.md` — when page structure, not just copy, needs work.
- `skills/marketing/ab-testing.md` — testing the variants you produce.
- `skills/marketing/research-to-content-brief.md` — briefs from customer research.
