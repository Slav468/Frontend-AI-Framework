---
name: A/B Testing
description: Design, run, and interpret A/B tests with correct sample sizes, single-variable changes, and guardrail metrics — and turn one-off experiments into an ongoing experimentation program with an ICE-scored backlog and a wins playbook.
tier: extended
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
  - "Do NOT peek at results and stop early — optional stopping before sample size inflates false positives; pre-commit to sample size and duration."
  - "Do NOT test a change too small to detect — an undetectable variant wastes a full test cycle; make the change bold enough to move the primary metric."
  - "Do NOT run more variants than the traffic supports — every added variant raises the multiple-comparisons risk without Bonferroni correction."
  - "Do NOT change variants, mix in new traffic sources, or cherry-pick segments mid-test — analyze only at the pre-specified endpoint."
examples:
  - label: 'High-exit checkout flow test'
    input: '20% of users abandon at the billing page — test reducing form fields'
    output: 'Hypothesis documented, two variants (9-field vs 5-field), sample size ~47k/variant at 3% baseline for a 10% lift, guardrails: error rate and completion time. Variant B wins at p<0.05 after 3 weeks; pattern recorded in the wins playbook.'
---

# A/B Testing

Experiments are how you learn what actually moves a metric — not opinions. The
discipline is in the setup: a falsifiable hypothesis, a calculated sample size,
one variable per test, and a fixed endpoint. Without it, you are guessing with a
fancier name.

## When To Use

- Evaluating a UI change (headline, CTA, layout, checkout flow) before shipping it.
- Comparing two or more versions of an email, landing page, or ad creative.
- Building a continuous experimentation program: backlog, cadence, playbook.
- Deciding "should I test this?" for a change with measurable traffic behind it.

## When NOT To Use

- Traffic too low to reach sample size in weeks — run sequential before/after
  evaluations or qualitative tests instead.
- Pure technical SEO changes (canonicals, redirects) — use `skills/seo/technical.md`
  and `skills/nextjs/metadata.md`.
- Building dashboards or instrumentation — use `skills/marketing/analytics.md`.
- Choosing what to optimize in the first place — use `skills/marketing/cro.md`.

## Method

1. **Write the hypothesis in a fixed structure:**

   ```text
   Because [observation/data],
   we believe [change]
   will cause [expected outcome]
   for [audience].
   We'll know this is true when [metric moves by X].
   ```

   "Changing the button color might increase clicks" is not a hypothesis. Heatmap
   evidence + a specific metric + a minimum detectable effect (MDE) is.

2. **Calculate sample size** from the baseline conversion rate, MDE, power ≥ 80%,
   and α = 0.05. Calculators: Evan Miller's, Optimizely's.

   Quick reference (visitors per variant, 80% power, α = 0.05):

   | Baseline | 10% lift | 20% lift | 50% lift |
   | -------- | -------- | -------- | -------- |
   | 1%       | ~150k    | ~39k     | ~6k      |
   | 3%       | ~47k     | ~12k     | ~2k      |
   | 5%       | ~27k     | ~7k      | ~1.2k    |
   | 10%      | ~12k     | ~3k      | ~550     |

3. **Pick the test type the traffic supports:** A/B (two versions, one change) for
   moderate traffic; A/B/n for more; split URL when the change lives at different
   URLs; MVT only with very high traffic — it needs a different statistical model.
4. **Define metrics before launch.** Primary: the single metric used to call the
   test. Secondary: explain why/how it worked. Guardrails: metrics that must not
   get worse (bounce rate, error rate, revenue per visitor, refund rate) — stop the
   test if a guardrail turns significantly negative.
5. **Allocate traffic deliberately.** 50/50 is the default; 90/10 or 80/20 limits
   exposure to a risky variant; ramp from small to full when technical risk is high.
   Keep assignment sticky — a user sees the same variant on return — and balanced
   across time of day and week.
6. **Choose the implementation.** Client-side (PostHog, Optimizely, VWO) is quick
   but can flicker; server-side (PostHog, LaunchDarkly, Split) renders the variant
   before paint and needs development work. QA every variant before launch.
7. **Run without peeking.** Monitor for technical issues and segment quality, but
   do not look at p-values to decide when to stop.
8. **Analyze at the endpoint:** reached sample size → check confidence intervals →
   effect size vs MDE → secondary metrics consistent → guardrails clean → segment
   deltas (mobile vs desktop, new vs returning). A significant winner ships; a
   significant loser is a learning; no difference means more traffic or a bolder
   change was needed.

### From one-off tests to an experimentation program

- **Backlog sources:** analytics drop-offs, customer research, competitor UX,
  support tickets, heatmaps, and "significant loser" past tests.
- **ICE prioritization:** score each hypothesis 1–10 on Impact, Confidence, Ease;
  ICE = (I + C + E) / 3. Re-score monthly.
- **Velocity targets:** 4–8 experiments/month; a 20–30% win rate is healthy for a
  mature program (sustained higher usually means conservative hypotheses); average
  test duration 2–4 weeks; 20+ hypotheses queued.
- **Wins playbook:** for every concluded test record hypothesis, sample size,
  result with CI and p-value, guardrail outcomes, segment deltas, why it worked
  or failed, the reusable pattern, and other pages where it might apply.
- **Cadence:** weekly guardrail check, bi-weekly conclude + launch next, monthly
  velocity review and backlog replenishment, quarterly playbook audit.

## Checkpoints

- [ ] Hypothesis follows the fixed structure with a metric and an MDE.
- [ ] Sample size calculated from baseline, MDE, power ≥ 80%, α = 0.05.
- [ ] One variable changed per variant; test type matches available traffic.
- [ ] Primary, secondary, and guardrail metrics defined before launch.
- [ ] Assignment sticky and traffic split balanced across time.
- [ ] Variants QA'd; tracking verified before launch.
- [ ] Test runs to the pre-specified endpoint — no peeking, no mid-test edits.
- [ ] Results analyzed with confidence intervals, guardrails, and segment deltas.
- [ ] Outcome documented in the wins playbook with the reusable pattern.

## Done-when

- A test ran (or a program exists) with documented hypothesis, sample size,
  metrics, and endpoint — and the decision (ship / keep control / inconclusive)
  follows the analysis rules above.
- Winning variants are shipped and their patterns recorded; losers and
  inconclusive results are documented as learnings that feed the next backlog.
- The experimentation program has a live backlog, ICE-ranked, with velocity
  tracked against targets.

## See also

- `skills/marketing/analytics.md` — instrumentation and experiment measurement.
- `skills/marketing/cro.md` — where test hypotheses come from.
- `skills/marketing/experiment-results-interpreter.md` — interpreting and
  reporting concluded experiments.
- `skills/nextjs/metadata.md` — testing metadata, titles, and CTAs.
