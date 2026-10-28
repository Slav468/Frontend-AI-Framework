---
name: Conversion Rate Optimization (CRO)
description: Systematically improve conversion rates through heuristic evaluation, friction mapping, hypothesis prioritization, and structured experimentation — without
sacrificing SEO or accessibility.
tier: core
tags:
  - marketing
  - cro
  - conversion
  - optimization
category: marketing
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/general.yml]
globs:
  - '**/*.{md,txt,ts,tsx,jsx,js,html,css,scss}'
alwaysApply: false
anti-patterns:
  - "Do NOT optimize conversion at the expense of accessibility — excluding users never helps long-term."
  - "Do NOT make changes without measuring their impact — use A/B tests or at minimum before/after analytics."
  - "Do NOT focus only on the highest-traffic pages — optimize the highest-impact opportunities first."
  - "Do NOT ship a redesigned checkout without QA on mobile and multiple payment providers."
examples:
  - label: 'Improve e-commerce checkout conversion'
    input: 'Checkout conversion rate is 2.3%, industry benchmark is 3.2%'
    output: 'Heuristic audit identifies 5 friction points: guest checkout hidden, redundant form fields, unclear shipping costs, missing trust signals, mobile keyboard
    issues. Prioritized backlog with 1.26x potential lift.'
---

# Conversion Rate Optimization (CRO)

CRO is the systematic process of removing friction and clarifying value so that more visitors complete a desired action. It combines qualitative insight (heatmaps, user
testing, support tickets) with quantitative data (analytics, funnel analysis, A/B tests) to build and validate hypotheses — always with both conversion and user
experience in mind.

## When To Use

- Conversion rate is below benchmark or trending downward despite healthy traffic.
- Before a redesign or checkout flow change, to catch UX regressions.
- When you need to prioritize which optimization opportunities will move the needle most.
- After an A/B test to feed learnings back into the CRO backlog.

## When NOT To Use

- Building the initial funnel or first conversion path — use `skills/nextjs/app-router-patterns.md` and `skills/nextjs/metadata.md`.
- SEO on stable sites — use `skills/seo/technical.md`.
- Running experiments — use `skills/marketing/ab-testing.md`.
- Measuring performance — use `skills/marketing/analytics.md`.

## Method

1. **Heuristic evaluation.** Audit the page or funnel against established CRO principles: clarity of value proposition, visual hierarchy, form length, trust signals,
   mobile friction, and loading performance. Use checklists like the ones from Baymard Institute or Nielsen Norman Group.
2. **Friction mapping.** Walk the conversion path from a first-time visitor's perspective. Identify every point where the user hesitates, abandons, or is asked for
   information that doesn't serve them. Use heatmaps (Hotjar, FullStory), session recordings, and exit-intent data to validate hypotheses.
3. **Data-driven prioritization.** For each friction point, estimate the impact: (traffic % × conversion rate uplift × value per conversion). Use an ICE or RICE scoring
   model to rank. Focus first on high-traffic, high-impact, low-effort opportunities.
4. **Hypothesis generation.** Frame each change as an if-then statement tied to a specific metric: "If we reduce the checkout form from 9 to 5 fields, then form
   completion will increase by at least 8%."
5. **Experimentation.** Run A/B tests (use `skills/marketing/ab-testing.md`) on the highest-priority hypotheses. For low-traffic pages, consider sequential testing or
   qualitative-only changes.
6. **Implement and monitor.** Ship winning variants, but continue monitoring the page for regressions in other metrics. Conversion gains can be temporary due to external
   factors (seasonality, competition).

### CRO checklist

| Area             | Checks                                                        |
|------------------|---------------------------------------------------------------|
| Value prop       | Clear, above-the-fold, matched to traffic source intent       |
| Visual hierarchy | Primary CTA is the most visually prominent element            |
| Forms            | Minimal fields, inline validation, clear error states         |
| Trust signals    | Security badges, testimonials, guarantees, contact info       |
| Mobile           | Tap targets ≥44px, no horizontal scroll, fast input types     |
| Social proof     | Reviews, live visitor counts, recent activity                 |
| Urgency/scarcity | Inventory, time-limited offers, only shown when true          |

### Page-Specific considerations

| Page type    | Priority areas                                                |
|--------------|---------------------------------------------------------------|
| Landing page | Value prop, CTA above fold, no navigation distractions        |
| Product page | Images (zoom, 360), reviews, stock urgency, CTA contrast      |
| Checkout     | Guest option, progress indicator, auto-fill, payment trust    |
| Signup form  | Progressive profiling, social login, inline validation        |
| FAQ          | Accordion UX, searchability, featured snippets                |
| Blog post    | Related posts, email capture, clear CTA to next step          |

## Checkpoints

- [ ] Heuristic evaluation completed against CRO checklist (value prop, visual hierarchy, trust signals, forms, mobile).
- [ ] Friction points identified using heatmaps, session recordings, or user testing data.
- [ ] Opportunities prioritized using ICE or RICE scoring model.
- [ ] Hypotheses framed as if-then statements tied to specific metrics.
- [ ] A/B tests designed for the highest-priority hypotheses before shipping.
- [ ] Page-Specific considerations applied (checkout, signup, product page, etc.).
- [ ] Changes do not degrade accessibility or SEO (no content removal for space).
- [ ] Winning variants shipped with monitoring for regression in guardrail metrics.

## Done-when

- A heuristic audit identifies friction points on the target page(s).
- Friction points are prioritized by impact and effort using a scoring model.
- A testable hypothesis is defined for the top opportunity.
- If A/B tested: the test is properly designed with sample size, guardrails, and fixed duration.
- Changes are shipped only if they improve or maintain both conversion and user experience.

## See also

- `skills/marketing/ab-testing.md` — experiment design for CRO hypotheses.
- `skills/marketing/analytics.md` — funnel analysis and insight validation.
- `skills/seo/technical.md` — technical health that affects conversion.
- `skills/accessibility/testing.md` — ensuring CRO changes don't harm accessibility.
