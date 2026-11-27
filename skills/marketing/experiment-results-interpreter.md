---
name: Experiment Results Interpreter
description: Interpret A/B test results in plain language and return a ship/rollback/extend/hold recommendation with rationale, plus a copy-paste stakeholder summary. Works from p-values, confidence intervals, or raw visitor/conversion counts.
tier: extended
tags:
  - marketing
  - experimentation
  - analysis
category: marketing
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/general.yml]
globs:
  - '**/*.{md,txt,ts,tsx,jsx,js,json}'
alwaysApply: false
anti-patterns:
  - "Do NOT decide from raw counts — always normalize by sample size; absolute conversions without rates mislead."
  - "Do NOT call a result significant without showing the basis — p-value, CI, or the z-test computation must be visible."
  - "Do NOT recommend Ship while guardrails are degraded without flagging the conflict."
  - "Do NOT skip the stakeholder summary because the answer is Rollback or Inconclusive — bad news travels worse when unexplained."
examples:
  - label: 'Raw counts pasted from a dashboard'
    input: 'Control: 5,200 visitors / 156 conversions. Treatment: 5,180 visitors / 182 conversions. Ran 5 days.'
    output: 'Two-proportion z-test → p<0.05, lift +16.7%; maturation warning (5 days < 7) → recommendation EXTEND despite significance; stakeholder summary in plain language with the numbers filled in.'
  - label: 'Guardrail conflict'
    input: 'p=0.03, +4% signup lift, but page load time regressed 300ms'
    output: 'HOLD — significant positive lift on the primary metric, degraded guardrail; investigate the load-time regression before shipping; recommendation carries three rationale bullets.'
---

# Experiment Results Interpreter

Takes A/B test results — pasted from a dashboard or described in plain text — and
returns a plain-language significance assessment, a decision with documented
rationale, and a ready-to-paste stakeholder summary. No statistics background or
database access required.

## When To Use

- A test finished (or is nearly done) and someone must decide: ship, roll back,
  extend, or hold.
- Results exist in any form: p-value, confidence interval, or raw counts.
- A stakeholder-facing summary of the result is needed.

## When NOT To Use

- Designing the test before it runs (hypothesis, sample size, guardrails) — use
  `skills/marketing/ab-testing.md`.
- Building dashboards or tracking infrastructure — use
  `skills/marketing/analytics.md`.
- Choosing what to test next — route the learning through
  `skills/marketing/cro.md`.

## Procedure

1. **Validate input.** Minimum: a primary metric and at least one result value.
   Missing metric → ask once ("What was this experiment measuring?"); if the
   user says "primary metric" without naming it but supplies values, proceed
   using that placeholder. No results at all → ask for either p-value/CI or
   visitors + conversions per variant. Never ask more than one clarifying
   question at a time.
2. **Parse the setup.** Test name/feature, hypothesis (infer if unstated),
   variants, the single primary decision metric (if several are named, ask the
   user to designate one), guardrails, duration, sample size.
3. **Assess significance.**
   - p < 0.05 → significant; 0.05 ≤ p < 0.10 → borderline; p ≥ 0.10 → not
     significant.
   - CI excludes 0 (or 1 for ratios) → significant; barely excludes → borderline.
   - Raw counts only → two-proportion z-test: pool p, compute SE =
     sqrt(p_pool·(1−p_pool)·(1/n₁+1/n₂)), z = (p₂−p₁)/SE; |z| > 1.96 →
     significant, |z| > 1.645 → borderline. Show lift as ((p₂−p₁)/p₁)×100%
     rounded to one decimal.
   - **Maturation flag**: test ran < 7 days → weekly seasonality may not be
     captured; recommend extending regardless of the significance result.
   - **Sample flag**: fewer than 100 conversions per variant → results may be
     unreliable; recommend extending.
4. **Recommend** from the matrix:

| Significance | Direction | Guardrails | Recommendation |
|---|---|---|---|
| Significant | Positive | OK / not measured | **Ship** |
| Significant | Negative | Any | **Rollback** |
| Significant | Positive | Degraded | **Hold** — investigate conflict first |
| Borderline | Any | OK | **Extend** |
| Not significant | Any | Any | **Inconclusive** — do not ship |
| Insufficient sample / <7 days | Any | Any | **Extend** |

   Rationale is exactly three bullets: what the data shows, why the
   recommendation follows, the next concrete action.
5. **Draft the stakeholder summary.** Three to four sentences, copy-paste ready:
   what was tested, the result, the recommendation, what happens next. No
   statistical jargon without a plain-language gloss; concrete numbers (lift %,
   sample size) filled in, never blank; factual tone, not promotional.

## Checkpoints

- [ ] Primary metric and result values present (or the one needed question asked).
- [ ] Exactly one primary decision metric designated.
- [ ] Significance verdict backed by a shown computation or provided statistic.
- [ ] Lift computed and shown to one decimal place.
- [ ] Maturation (<7 days) and sample (<100 conversions) flags checked and
      surfaced.
- [ ] Guardrail degradation gates the recommendation (Hold, not Ship).
- [ ] Recommendation is one of Ship / Rollback / Extend / Hold / Inconclusive
      with exactly three rationale bullets.
- [ ] Stakeholder summary written, plain-language, numbers filled in.

## Done-when

- The four-part output exists: Test Summary, Results Interpretation,
  Recommendation (with the three-bullet rationale), Draft Stakeholder Summary.
- The decision is traceable to the matrix — including the honest Inconclusive,
  which is a valid outcome, not a failure.
- Follow-up routed correctly: test design back to
  `skills/marketing/ab-testing.md`, dashboards to
  `skills/marketing/analytics.md`.

## See also

- `skills/marketing/ab-testing.md` — designing the experiment this interprets.
- `skills/marketing/analytics.md` — dashboards and event tracking.
- `skills/marketing/cro.md` — backlog of what to test next.
