---
name: Marketing Psychology
description: Apply mental models and behavioral science to marketing decisions — why people buy, which bias or principle explains a conversion problem, and how to influence behavior ethically. A diagnostic lens for funnels, pricing, copy, and growth.
tier: extended
tags:
  - marketing
  - psychology
  - persuasion
category: marketing
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/general.yml]
globs:
  - '**/*.{md,txt,ts,tsx,jsx,js,json}'
alwaysApply: false
anti-patterns:
  - "Do NOT deploy scarcity or urgency that is not real — fake countdowns and invented stock warnings destroy trust when discovered."
  - "Do NOT apply a bias because it sounds powerful — start from the behavior you want and the blocker in the way, then pick the model that fits."
  - "Do NOT blame the customer ('they're not serious') — attribution error: when people don't convert, examine the process first."
  - "Do NOT optimize a local optimum — better subject lines won't fix the wrong channel; find the bottleneck before tuning anything."
examples:
  - label: 'Diagnosing low trial conversion'
    input: 'Plenty of signups, few activate to paid; nothing obviously broken'
    output: 'BJ Fogg check: motivation is there (they signed up), ability is low (setup friction) — reduce activation energy (pre-fill, template, quick win), add prompts at the aha moment rather than more persuasion copy.'
  - label: 'Pricing page framing'
    input: 'Users stall at $90/month plan'
    output: 'Mental accounting reframes cost ("$3/day"), anchored middle tier makes it relative, loss-aversion copy states what staying on free costs them; defaults pre-select the recommended plan.'
---

# Marketing Psychology & Mental Models

Mental models are thinking tools: identify which apply, explain the psychology,
give the concrete marketing application, and implement it ethically. The fastest
use is diagnostic — match the challenge to the models in the reference table.

## When To Use

- Explaining or fixing a conversion, pricing, trust, or retention problem.
- Choosing persuasion levers for a page, campaign, or product flow.
- Sanity-checking a marketing plan against known behavioral effects.

## When NOT To Use

- Page-level implementation of the chosen levers — use `skills/marketing/cro.md`.
- Writing the copy itself — use `skills/marketing/copywriting.md` and
  `skills/marketing/copy-editing.md`.
- Running the resulting experiment — use `skills/marketing/ab-testing.md`.

## Strategic thinking models

- **First principles / 5 Whys** — don't copy competitors' channel choices; ask
  why until the root need appears.
- **Jobs to Be Done** — people hire products for outcomes, not features
  (`skills/product/jobs-to-be-done-extractor.md`).
- **Inversion** — list what would guarantee campaign failure and prevent each.
- **Pareto** — find the 20% of channels/customers/content driving 80% of results.
- **Theory of Constraints** — one bottleneck limits the funnel; fix traffic before
  tuning conversion, not the reverse.
- **Second-order thinking** — a flash sale boosts revenue now and trains
  discount-waiting later.
- **Opportunity cost / diminishing returns** — time on a low-ROI channel is time
  off a high-ROI one; the 10th blog post ≠ the 1st.
- **Local vs. global optima, map ≠ territory** — zoom out before zooming in;
  the dashboard is not the customer.
- **Barbell strategy** — ~80% budget on proven channels, ~20% on experimental
  bets; skip the mediocre middle.

## Buyer psychology essentials

- **Loss aversion** — losses feel ~2x gains; frame what inaction costs.
- **Social proof / bandwagon** — counts, testimonials, logos, reviews create
  confidence; "join X teams" beats "try our tool".
- **Endowment & IKEA effects** — trials and customization make people value what
  they (partly) own.
- **Zero-price effect** — free is psychologically different; $2→$1 is smaller
  than $1→$0.
- **Default & status-quo bias** — pre-select the recommended plan; make switching
  in feel safe and one-click easy.
- **Paradox of choice / Hick's Law** — three tiers beat seven; one clear CTA
  beats three.
- **Goal-gradient & Zeigarnik** — progress bars and "you're 80% done" pull people
  to finish.
- **Peak-end rule** — design a memorable peak and a strong ending, not a flat
  average experience.
- **Pratfall effect** — "we're not the cheapest, but…" can raise trust.
- **Mere exposure & rule of 7** — preference compounds with repeated, consistent
  touchpoints.
- **Availability heuristic** — vivid case studies make success feel achievable.

## Persuasion levers (ethical use)

Reciprocity (give value first — free tools, generous free tiers), commitment &
consistency (small yes → larger yes), authority (credentials, "featured in"),
unity ("built by marketers, for marketers"), scarcity/urgency (only when
genuine), foot-in-the-door (trial → paid → annual → enterprise), door-in-the-face
(enterprise tier first makes starter feel like a deal), framing (90% success vs.
10% failure), anchoring (higher number first), decoy (inferior third option makes
the target tier obvious), contrast (show the before-state).

## Pricing psychology

Charm pricing ($49) reads cheaper; round prices ($100) read premium. **Rule of
100**: under $100 quote percentage discounts ("20% off"), over $100 quote
absolute ("$50 off"). Good-better-best makes the middle reasonable. Mental
accounting: "$3/day" ≠ "$90/month" even when it is. Deeper pricing structure work
lives in `skills/marketing/pricing.md`.

## Delivery and growth mechanics

BJ Fogg: Behavior = Motivation × Ability × Prompt — all three, or nothing
happens. EAST: make it Easy, Attractive, Social, Timely. Activation energy: make
step one trivially easy (pre-fill, templates). North Star metric: one metric that
captures delivered value. Flywheel/compounding/network effects: design loops
(content → traffic → leads → case studies → content). Switching costs (earned,
not trapped): integrations, accumulated data, team adoption.

## Quick reference

| Challenge | Models to reach for |
|---|---|
| Low conversions | Hick's Law, activation energy, BJ Fogg |
| Price objections | Anchoring, mental accounting, loss aversion |
| Building trust | Authority, social proof, pratfall effect |
| Creating urgency | Scarcity (genuine), Zeigarnik, loss aversion |
| Retention/churn | Endowment, switching costs, status-quo bias |
| Growth stalling | Theory of constraints, Pareto, compounding |
| Decision paralysis | Paradox of choice, defaults, nudges |
| Onboarding drop-off | Goal-gradient, IKEA effect, commitment |

## Checkpoints

- [ ] The target behavior and its current blocker stated before choosing models.
- [ ] Chosen models justified against the blocker, not trendiness.
- [ ] Any scarcity/urgency claim is factually true.
- [ ] Funnel checked for the actual bottleneck (traffic vs. conversion) first.
- [ ] Copy avoids blaming the user; process problems addressed.
- [ ] Second-order effects considered (discount training, dark-pattern backlash).
- [ ] `context/product-marketing.md` audience beliefs and journey stage used.

## Done-when

- The marketing question is answered with named models, their psychology, a
  concrete application, and an ethical check.
- The application is routed to the owning skill (page → cro, copy →
  copywriting, test → ab-testing) for execution.

## See also

- `skills/marketing/cro.md` — applying psychology to page optimization.
- `skills/marketing/pricing.md` — pricing structure where these levers land.
- `skills/marketing/paywalls.md` — upgrade moments built on endowment and loss
  aversion.
- `skills/product/customer-research.md` — real beliefs beat assumed ones.
