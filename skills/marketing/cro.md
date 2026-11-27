---
name: Conversion Rate Optimization (CRO)
description: Audit marketing pages and forms for conversion problems across seven impact-ranked dimensions — value proposition, headlines, CTAs, visual hierarchy, trust signals, objections, friction — and deliver quick wins, high-impact changes, and test hypotheses.
tier: extended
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
  - "Do NOT optimize at the expense of accessibility or SEO — removing content or excluding users to lift conversion is a net loss."
  - "Do NOT assume — recommendations come from the 7-dimension audit and qualitative data (heatmaps, recordings, tickets); what you'd change is a hypothesis, not a fact."
  - "Do NOT default to opinion-based changes — structure every recommendation as a quick win, a high-impact change, or a hypothesis worth A/B testing."
  - "Do NOT audit only the highest-traffic page — a 'this page isn't converting' request with just a URL still starts from the full framework."
examples:
  - label: 'Improve checkout conversion'
    input: 'Checkout conversion is 2.3%, benchmark 3.2% — what is wrong?'
    output: 'Audit finds: guest checkout hidden, redundant fields, unclear shipping costs, missing trust signals, mobile keyboard issues. Delivered as 3 quick wins, 2 high-impact changes, and 4 ICE-ranked test hypotheses.'
---

# Conversion Rate Optimization (CRO)

CRO is the systematic removal of friction and clarification of value so more
visitors complete the desired action. When someone shares a page — even just a
URL asking "why isn't this converting?" — run the framework below in order of
impact. Check `context/product-marketing.md` first for positioning, audience, and
known objections.

## When To Use

- "This page isn't converting", form abandonment, low conversion rate, or a
  general request for feedback on a marketing page.
- Before a redesign or checkout change, to catch UX regressions early.
- Prioritizing which optimization opportunities will move the needle most.
- Feeding the experimentation backlog — output should include test hypotheses.

## When NOT To Use

- Designing the test itself (sample size, endpoint, stats) — use
  `skills/marketing/ab-testing.md`.
- The signup/registration flow or post-signup activation as such — audit them
  with this framework, then hand implementation to
  `skills/nextjs/app-router-patterns.md`.
- Popups and modals strategy — use `skills/marketing/popups.md`.
- Measuring and instrumenting the funnel — use `skills/marketing/analytics.md`.

## Method

Audit across seven dimensions, in order of impact:

1. **Value proposition clarity (highest impact).** Can a visitor understand what
   this is and why they should care within 5 seconds? Is the benefit specific,
   differentiated, and written in the customer's language — not company jargon?
   Common failures: feature-focused instead of benefit-focused, too clever,
   trying to say everything instead of the most important thing.
2. **Headline effectiveness.** Communicates the core value? Specific enough to
   matter? Matches the traffic source's messaging? Strong patterns: "Get
   [outcome] without [pain point]", numbers and timeframes, "Join 10,000+ teams…".
3. **CTA placement, copy, hierarchy.** One clear primary action, visible without
   scrolling, copy that states value ("Start Free Trial", "Get My Report", "See
   Pricing") rather than a bare verb. Logical primary vs secondary structure;
   CTAs repeated at key decision points.
4. **Visual hierarchy and scannability.** A scanner gets the main message; the
   most important element is visually dominant; white space present; images
   support rather than distract.
5. **Trust signals and social proof.** Customer logos (recognizable ones),
   attributed testimonials with photos, case-study numbers, review scores,
   security badges where relevant. Placed near CTAs and after benefit claims.
6. **Objection handling.** Price/value concerns, "will it work for my
   situation?", implementation difficulty, "what if it doesn't work?" — answered
   through FAQ, guarantees, comparisons, process transparency.
7. **Friction points.** Too many form fields, unclear next steps, confusing
   navigation, needlessly required information, mobile issues, slow loads.

### Page-specific priorities

| Page type    | Focus first                                                |
| ------------ | ---------------------------------------------------------- |
| Homepage     | Positioning for cold visitors, path to commonest conversion |
| Landing page | Message match with source, single CTA, no nav distractions  |
| Pricing      | Plan comparison, obvious recommendation, choice anxiety     |
| Product      | Feature→benefit connection, use cases, path to try/buy      |
| Blog post    | Contextual CTAs matching the topic, inline at stopping points |

### Form optimization checks

Minimal fields with inline validation, multi-step where the form is long, clear
error states, mobile input types (`type="email"`, `inputmode="numeric"`),
progressive profiling, and social login where appropriate. Test form changes as
dedicated experiments — forms are the highest-abandonment surface.

**Deliver in three tiers:** Quick Wins (easy, likely immediate impact) →
High-Impact Changes (more effort, bigger lift) → Test Ideas (hypotheses worth an
A/B test rather than assumptions), plus 2–3 copy alternatives for headlines and
CTAs. Rank hypotheses with ICE and pass them to `skills/marketing/ab-testing.md`.

## Checkpoints

- [ ] Page type, primary conversion goal, and traffic source identified.
- [ ] All seven dimensions audited in impact order.
- [ ] Findings grounded in evidence — heatmaps, recordings, tickets, or the page itself.
- [ ] Recommendations split into Quick Wins / High-Impact / Test Ideas.
- [ ] Test hypotheses framed as if-then statements tied to specific metrics.
- [ ] Copy alternatives (2–3, with rationale) provided for headlines and CTAs.
- [ ] Changes checked against accessibility (`skills/accessibility/testing.md`)
      and SEO — no content removed for space.
- [ ] Forms reviewed for field count, validation, and mobile input behavior.

## Done-when

- The audit is delivered with the three-tier structure and evidence per finding.
- Every recommendation is either implemented as a quick win, planned as a
  high-impact change, or converted into an experiment hypothesis.
- The page keeps its accessibility and SEO integrity after changes ship.

## See also

- `skills/marketing/ab-testing.md` — running the hypotheses this audit produces.
- `skills/marketing/analytics.md` — funnel data and insight validation.
- `skills/marketing/popups.md` — popup and modal conversions.
- `skills/marketing/marketing-psychology.md` — why the persuasion levers work.
- `skills/nextjs/app-router-patterns.md` — building the funnel structure itself.
