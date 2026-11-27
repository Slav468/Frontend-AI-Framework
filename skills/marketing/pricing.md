---
name: Pricing Strategy
description: Design or audit pricing — packaging, value metric, tier structure, price points and the pricing page itself. Covers willingness-to-pay research, when and how to raise prices, and whether AI agents can read your pricing page.
tier: extended
tags:
  - marketing
  - pricing
  - monetization
category: marketing
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/general.yml]
globs:
  - '**/*.{md,txt,ts,tsx,jsx,js,json}'
alwaysApply: false
anti-patterns:
  - "Do NOT anchor price on competitors or cost to serve — match a competitor's number copies their economics, not yours; cost is a floor, never the basis."
  - "Do NOT price ultra-low ($9/mo) to reduce friction — it buys false traction from people who would never pay a real price and is brutal to raise later."
  - "Do NOT grandfather existing customers forever — run the math: $50/mo that should be $250/mo is a $2,400/yr gap; grandfathering is a grace period, not a permanent exemption."
  - "Do NOT hide prices behind 'Contact us' or images — agents and LLMs that shortlist tools cannot quote pricing they cannot parse, and those deals are lost invisibly."
examples:
  - label: 'First price for a new product'
    input: 'Prosumer photo tool, no pricing yet, self-serve'
    output: 'Start ~$10/mo (prosumer bucket), ship it, watch flinch vs. pay. Signal within a week beats a quarter of modeling; raise once buyers pay without hesitation.'
  - label: 'Price increase rollout'
    input: 'Existing base at $50/mo, market moved up, conversion >40%, monthly churn <3%'
    output: 'Raise new signups first, then migrate 5-10% of base in waves; announce the why months ahead with a lock-in-annual or credit offer. Accept some churn — usually the least-profitable accounts.'
---

# Pricing Strategy

Pricing has three axes and they are decided in this order: **packaging** (what is
in each tier), **metric** (what you charge for), **price point** (how much).
Value-based pricing means landing between the next best alternative (the floor
for differentiation) and the customer's perceived value (the ceiling). Cost to
serve is a baseline, not a basis.

## When To Use

- Designing pricing from scratch or restructuring tiers and plans.
- Choosing or validating a value metric, deciding freemium vs. trial.
- Planning a price increase, annual-vs-monthly discount, or enterprise tier.
- Auditing an existing pricing page for clarity, transparency, and AI-agent
  readability (teardown, not conversion optimization).

## When NOT To Use

- In-app upgrade screens and feature gates — use `skills/marketing/paywalls.md`.
- Conversion rate of the pricing page (layout, forms) — use
  `skills/marketing/cro.md`.
- Offer construction for services/courses (bonuses, guarantees, naming) — use
  `skills/marketing/product-marketing.md` context plus `skills/marketing/copywriting.md`.
- Pricing psychology deep-dive — use `skills/marketing/marketing-psychology.md`.

## Core playbooks

### Day one: pick a price you can learn from

The frameworks below optimize an existing price; day one you place a bet.
Order-of-magnitude rule by who you serve:

- **~$10/mo** — prosumer / individual, high volume, low touch
- **~$100/mo** — SMB / team tool (the SaaS default)
- **~$1,000/mo** — mid-market / business-critical / sales-assisted

Avoid the $9 trap: ultra-low pricing creates signups that look like validation
but come from people who would never pay real money, and the cheapest customers
churn most and complain loudest. Round-and-slightly-higher beats clever-and-cheap.

### Value metrics

The metric is what you charge for; it must scale with value received. Ask: "as a
customer uses more of this, do they get more value?" Common choices: per seat
(collaboration), per usage (variable consumption), per feature (modular), per
contact/record (CRM/email), per transaction (payments/marketplaces), flat fee
(simple products). The value metric picks the pricing model.

### Tier structure (Good-Better-Best)

- **Good** — core features, limited usage, low price.
- **Better** — full features, reasonable limits, the anchor and recommended tier.
- **Best** — everything, advanced features, 2-3x the Better price.

Differentiate via feature gating, usage limits, support level, or access (API,
SSO, SSO-adjacent controls, custom branding).

### Research

- **Van Westendorp** — four questions (too expensive / too cheap / expensive but
  might consider / a bargain); the intersections give the acceptable price zone.
- **MaxDiff** — which features customers value most; results drive tier packaging.

### When to raise prices

Signals: competitors raised, prospects don't flinch, "it's so cheap!" feedback;
conversion >40%, monthly churn <3%; significant value shipped since last pricing.
Rollout, not a switch:

1. Test on new customers first — they have no anchor and give a clean read.
2. Grandfather as a transition, not forever (see anti-patterns).
3. Move 5-10% of the base per wave; watch churn and support volume between waves.
4. Communicate the why months ahead with a generous option (annual lock-in,
   grace window, one-time credit).

### Pricing page

Above the fold: tier comparison, recommended tier highlighted, monthly/annual
toggle, per-tier CTA. Common elements: who each tier is for, FAQ, annual discount
callout (17-20%), guarantee, trust signals. Psychology: anchor high first, middle
tier is best value (decoy), charm pricing ($49) for value-focused, round pricing
($50) for premium.

### Teardown: humans + AI agents

Score the page on two axes: human buyer experience (value-prop clarity, plan
differentiation, cognitive load, trust, transparency) and AI-agent readiness
(machine-readable prices in text, per-tier depth stated, extractable FAQ,
structured data). Fast check — the "paste test": give the URL to a browsing AI
and ask "what are the plans and prices?" A clean miss predicts agent failure.
Fixes are usually high-impact/low-effort: prices as text plus `Offer` schema —
hand implementation to `skills/seo/schema.md` and `skills/seo/ai-seo.md`.

## Checkpoints

- [ ] Packaging, value metric, and price point decided in that order.
- [ ] Price sits between next best alternative and perceived value, not on cost.
- [ ] Value metric scales with customer value and is hard to game.
- [ ] Tiers differentiated on at least one clear axis; Better tier is the anchor.
- [ ] Price increase tested on new customers and rolled out in waves (5-10%).
- [ ] Annual discount strategy defined (17-20%) and enterprise path planned.
- [ ] Pricing page passes the paste test: prices machine-readable, not in images.
- [ ] `context/product-marketing.md` consulted for ICP and business model.

## Done-when

- A pricing structure exists (tiers, metric, price points, annual discount) with
  the reasoning documented against value and alternatives.
- Any price change has a rollout plan: new-customer test, staggered waves,
  advance communication with a softening offer.
- Pricing page audited on both axes; AI-readability fixes either applied or
  routed to `skills/seo/schema.md` / `skills/seo/ai-seo.md`.

## See also

- `skills/marketing/paywalls.md` — in-app upgrade moments.
- `skills/marketing/churn-prevention.md` — cancel flows and save offers.
- `skills/marketing/ab-testing.md` — testing pricing changes.
- `skills/marketing/marketing-psychology.md` — anchoring, decoy, charm pricing.
- `skills/marketing/copywriting.md` — pricing page copy.
