---
name: A/B Testing
description: Design, execute, and interpret A/B (and multivariate) tests with correct sample sizes, statistical methodology, and guardrail analysis — then ship winning
variants safely.
tier: core
tags:
  - marketing
  - ab-testing
  - experimentation
category: marketing
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/general.yml]
globs:
  - '**/*.{md,txt,ts,tsx,jsx,js,json}'
alwaysApply: false
anti-patterns:
  - "Do NOT peek at results daily and stop early — peeking inflates false-positive rate via optional stopping."
  - "Do NOT ship changes based on 'trending toward significance' — non-significant results are inconclusive, not losing."
  - "Do NOT test too many variants — each additional variant increases the multiple-comparisons false-positive risk."
  - "Do NOT ignore interaction effects — a winner in one segment may lose for another."
examples:
  - label: 'High-exit checkout flow test'
    input: '20% of users abandon at the billing page — test reducing form fields'
    output: 'Two-variant test: original 9-field form vs. 5-field form. Sample size: 8,400 visitors per variant at 80% power. Guardrails: error rate, form-completion time.
    Result: variant B wins (p<0.05), shipped after 2 weeks.'
---

# A/B Testing

Experiments are how you learn what actually moves a metric — not opinions, not HiPPOs. The discipline is in the setup: correct sample size, single-variable changes, and
clear stopping criteria. Without it, you're just guessing with a fancier name.

## When To Use

- Evaluating a UI change (button copy, layout, checkout flow) before shipping.
- Testing headlines, CTAs, or page structure for SEO or conversion impact.
- Comparing two or more versions of an email, landing page, or ad creative.
- Validating that a redesign improves or at least does not regress key metrics.

## When NOT To Use

- One-off decisions with negligible traffic volume — the test would take months to conclude.
- SEO changes — use `skills/seo/technical.md` (canonicals, redirects) and `skills/nextjs/metadata.md`.
- Building dashboards — use `skills/marketing/analytics.md`.
- Conversion rate optimization strategy — use `skills/marketing/cro.md`.

## Method

1. **State the hypothesis with direction and minimum detectable effect (MDE).** "Changing the CTA from 'Submit' to 'Get Started' will increase sign-ups by at least 5%."
   The MDE drives the sample size.
2. **Calculate sample size.** Use the baseline conversion rate, MDE, desired statistical power (80% minimum), and significance threshold (α = 0.05). See the reference
   table below.
3. **Run only one variable change per test.** Multivariate or interaction effects require a different statistical model and larger sample sizes.
4. **Define primary and guardrail metrics before launch.** Primary: the metric the hypothesis targets. Guardrails: bounce rate, page load time, error rate, revenue per
   visitor — anything that could regress while the primary metric improves.
5. **Do not peek.** Commit to a fixed runtime. Optional stopping inflates Type I error.
6. **Analyze and act.** If significant and effect > MDE, ship the variant. If not significant, either run longer (if under-powered) or ship nothing and learn.

### Sample size reference table

For a baseline conversion rate of 3%:

| MDE              | Power | Significance                | Visitors per variant  |
|------------------|-------|-----------------------------|-----------------------|
| 5% (0.15pp)      | 80%   | α=0.05 (two-sided)          | ~28,000               |
| 5% (0.15pp)      | 80%   | α=0.05 (one-sided)          | ~22,000               |
| 10% (0.30pp)     | 80%   | α=0.05                      | ~7,200                |
| 15% (0.45pp)     | 80%   | α=0.05                      | ~3,200                |

### Common mistakes

1. **Testing too many variants** — each additional variant inflates false-positive risk; use Bonferroni correction or limit to A/B.
2. **Peeking and stopping early** — checking p-values daily and stopping when significant inflates Type I error; commit to a fixed duration.
3. **Under-powered tests** — running 7-day tests when sample size says 3,000 visitors are needed means you'll miss real effects 50% of the time.
4. **Ignoring interaction effects** — a change that wins overall may lose for a key segment (e.g. mobile users).
5. **Post-hoc filtering** — analyzing results only after seeing them introduces bias; segment analysis must be pre-specified.
6. **No guardrails** — shipping based on primary metric alone can regress revenue, bounce rate, or error rate.

## Checkpoints

- [ ] Hypothesis stated with direction and minimum detectable effect (MDE).
- [ ] Sample size calculated from baseline rate, MDE, power ≥ 80%, α = 0.05.
- [ ] Only one variable changed per test variant.
- [ ] Primary and guardrail metrics defined before launch.
- [ ] Test duration fixed before launch — no peeking or early stopping.
- [ ] Assignment is random and users are bucketed consistently (sticky bucket IDs).
- [ ] Statistical method documented (frequentist vs. Bayesian, power analysis tool).
- [ ] Results analyzed only at the pre-specified endpoint.

## Done-when

- An A/B test is designed with a clear hypothesis, calculated sample size, and pre-specified primary + guardrail metrics.
- The test runs for the predetermined duration without early stopping or peeking.
- Results are analyzed at the fixed endpoint with a documented statistical method.
- If significant and effect > MDE, the winning variant is shipped; if not significant, the learning is documented and the hypothesis is revised.
- A learnings write-up maps the outcome back to qualitative insight or CRO backlog.

## See also

- `skills/marketing/analytics.md` — experiment analysis and dashboarding.
- `skills/marketing/cro.md` — conversion optimization prioritization and strategy.
- `skills/seo/technical.md` — technical SEO changes (usually run as experiments).
- `skills/nextjs/metadata.md` — A/B testing metadata, titles, CTAs.
