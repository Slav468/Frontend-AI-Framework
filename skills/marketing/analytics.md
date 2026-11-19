---
name: Marketing Analytics
description: Instrument, query, and interpret marketing performance data across SEO, content, social, email, and paid — producing dashboards, growth insights, and
experiment-ready metrics.
tier: extended
tags:
  - marketing
  - analytics
  - data
category: marketing
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/general.yml]
globs:
  - '**/*.{md,txt,ts,tsx,jsx,js,json}'
alwaysApply: false
anti-patterns:
  - "Do NOT report vanity metrics (impressions, followers, pageviews) without tying them to a business outcome."
  - "Do NOT mix attribution windows — keep UTM, channel, and time-window consistent across the analysis."
  - "Do NOT trust last-click attribution for budget decisions — segment by channel and device to correct bias."
  - "Do NOT ship a dashboard without validation steps — always show the query logic so findings can be reproduced."
examples:
  - label: 'Diagnose flat conversion rate'
    input: 'Conversions are flat despite rising traffic — investigate with GA4'
    output: 'Segment shows mobile drop-off at checkout step 2; hypothesis: payment field rendering issue on iOS Safari.'
---

# Marketing Analytics

Data without direction is noise. Analytics is a tool for making better product and marketing decisions — not for producing reports nobody reads. Start with the business
question, trace it to measurable signals, validate the data, then iterate.

## When To Use

- Measuring SEO performance (rankings, organic traffic, CTR).
- Evaluating content performance and identifying top-performing pages or topics.
- Tracking campaign KPIs: traffic, conversion rate, CAC, LTV, ROAS.
- Building or debugging dashboards in GA4, Mixpanel, Amplitude, or Looker.
- Investigating traffic drops, conversion drops, or unusual patterns.
- Preparing data for A/B test hypothesis generation.

## When NOT To Use

- SEO technical issues — use `skills/seo/technical.md` or `skills/seo/technical.md`.
- Setting up GA4 / GTM instrumentation from scratch — use `skills/nextjs/seo.md` and `skills/nextjs/metadata.md`.
- Creating content for social — use `skills/social/social.md`.
- Running experiments and experiments — use `skills/marketing/ab-testing.md`.
- Conversion rate optimization — use `skills/marketing/cro.md`.

## Method

1. **Define the North Star and guardrail metrics.** What single metric captures progress toward the business goal (e.g. sign-ups, revenue)? What guardrail protects
   against regressions (e.g. bounce rate, churn)?
2. **Trace the data path.** For each metric: source system → collection method → processing → visualization. Document UTM conventions, event taxonomy, and attribution
   window.
3. **Query with validation.** Write the query, then sanity-check it: does the total match the platform UI? Are there obvious outliers or data-gaps (e.g. sampling in GA4,
   ad-blocked sessions)?
4. **Segment before you conclude.** Break down by device, channel, geography, and user cohort. Flat aggregate metrics hide device-specific or channel-specific
   regressions.
5. **Build a focused dashboard.** Include only the 3–5 metrics that directly measure the North Star and guardrails. Add drill-down views for each segment.
6. **Translate to action.** Each metric that misses its target should map to a hypothesis and an owner. Analytics without actionability is just reporting.
7. **Set up alerts for anomalies** so the next drop is caught in hours, not weeks.

### Validation checklist

| Step                 | Check                                                          |
| -------------------- | -------------------------------------------------------------- |
| 1. Metric definition | Can you explain it in one sentence without jargon?             |
| 2. Data source       | Is the source reliable and the processing documented?          |
| 3. Query logic       | Can another person reproduce the number from raw data?         |
| 4. Sanity bounds     | Does the value fall within historical min/max ±3σ?             |
| 5. Segment check     | Does the segment behave similarly to the aggregate?            |
| 6. Attribution       | Are campaign parameters consistent across the analysis window? |

### Core principles

- **Trust before insight.** If you can't reproduce the number, you can't act on it. Always validate queries against the source UI at least once.
- **Segment everything.** An aggregate metric that's flat may hide a device-specific regression or a rising star channel.
- **Tie metrics to outcomes.** "SEO organic traffic +15%" matters; "impressions +15%" does not, unless tied to clicks, conversions, or revenue.
- **Guardrails are sacred.** A change that improves your North Star but degrades a guardrail metric must be evaluated holistically — ship only if net positive.
- **Alerts beat reports.** Automated anomaly detection on key segments catches problems in hours, not weeks.

## Checkpoints

- [ ] North Star and guardrail metrics defined with business outcome alignment.
- [ ] Data path documented (source → collection → processing → visualization).
- [ ] UTM conventions and event taxonomy standardized.
- [ ] Queries validated against source UI — numbers reproducible by another person.
- [ ] Metrics segmented by device, channel, geography, and key user cohort.
- [ ] Dashboard includes only 3–5 core metrics plus drill-down views.
- [ ] Each metric maps to a hypothesis and an owner.
- [ ] Anomaly alerts configured for key segments.

## Done-when

- A validated analytics setup exists with clearly defined North Star and guardrail metrics.
- A focused dashboard is in place showing segmented performance.
- Anomalies are detected via automated alerts, not manual report review.
- Actionable insights are produced, each with a hypothesis, owner, and next step.

## See also

- `skills/seo/technical.md` — measuring SEO technical health.
- `skills/seo/content.md` — content performance analysis.
- `skills/social/social.md` — social media performance measurement.
- `skills/marketing/ab-testing.md` — experiment analysis.
- `skills/marketing/cro.md` — conversion optimization insights.
