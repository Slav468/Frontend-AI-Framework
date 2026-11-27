---
name: Marketing Analytics
description: Set up, audit, and interpret marketing tracking — GA4/GTM events, UTM conventions, event naming — then turn validated data into decisions with segmentation, guardrail metrics, and anomaly alerts.
tier: extended
tags:
  - marketing
  - analytics
  - data
  - ga4
category: marketing
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/general.yml]
globs:
  - '**/*.{md,txt,ts,tsx,jsx,js,json}'
alwaysApply: false
anti-patterns:
  - "Do NOT track for data's sake — every event must inform a decision; quality of events beats quantity."
  - "Do NOT ship events without validation — verify firing, properties, and conversion counting in DebugView or GTM Preview before trusting reports."
  - "Do NOT put PII in event properties or skip consent handling — cookie consent is required in EU/UK/CA and data quality dies with leaks."
  - "Do NOT mix UTM, event-name, or attribution conventions mid-stream — inconsistent naming makes historical data unusable."
examples:
  - label: 'Diagnose flat conversion rate'
    input: 'Conversions are flat despite rising traffic — investigate with GA4'
    output: 'Segment shows mobile drop-off at checkout step 2; DebugView confirms signup_completed fires twice on iOS Safari (duplicate container); fix removes the second trigger.'
---

# Marketing Analytics

Tracking exists to answer questions and support decisions — start with the
decision, work backwards to the events, and validate the implementation before
trusting any number it produces.

## When To Use

- Setting up or auditing tracking for a marketing site or product (GA4, GTM,
  Mixpanel, Amplitude, PostHog, Segment).
- Defining a tracking plan: events, properties, naming conventions, conversions.
- Investigating traffic drops, conversion drops, or suspicious data patterns.
- Building focused dashboards and anomaly alerts for North Star metrics.

## When NOT To Use

- Choosing attribution models or reconciling numbers across tools — keep windows
  consistent first, then escalate to a dedicated attribution analysis.
- Designing and running experiments — use `skills/marketing/ab-testing.md`.
- Fixing what the funnel should be — use `skills/marketing/cro.md`.
- Content or social publishing decisions — use `skills/seo/content.md` and
  `skills/social/social.md` for what to make; come back here to measure it.

## Method

1. **Start from the decisions.** What will change based on this data? Define the
   North Star metric and the guardrail metrics that protect against regressions.
2. **Write the tracking plan** before implementing:

   ```text
   Event name | Category | Properties | Trigger | Notes
   ```

   Event types: pageviews (automatic, enhanced), user actions (clicks, form
   submissions), system events (signup completed, purchase, subscription
   changed), custom conversions (funnel stages).
3. **Name things consistently.** Object-action format, lowercase with underscores:
   `signup_completed`, `cta_hero_clicked`, `checkout_payment_completed`. Be
   specific in the name, put context in properties (`button_text`, `location`),
   avoid spaces and special characters, document every decision.
4. **Standardize UTM parameters** — lowercase everything, use one separator style,
   be specific but concise (`blog_footer_cta`, not `cta1`), keep all UTMs in a
   shared registry:

   | Parameter     | Purpose             | Example       |
   | ------------- | ------------------- | ------------- |
   | utm_source    | Traffic source      | google        |
   | utm_medium    | Marketing medium    | cpc, email    |
   | utm_campaign  | Campaign name       | spring_sale   |
   | utm_content   | Version identifier  | hero_cta      |
   | utm_term      | Paid search keyword | running+shoes |

5. **Implement GA4/GTM correctly.** GA4: property + data stream → gtag.js or GTM
   → enhanced measurement → custom events → mark conversions in Admin. GTM:
   tags execute, triggers decide when, variables supply dynamic values; push a
   structured `dataLayer` (`event`, `form_name`, `form_location`). In Next.js,
   wire scripts and metadata via `skills/nextjs/seo.md` and
   `skills/nextjs/metadata.md`.
6. **Validate the implementation.** GA4 DebugView for real-time events, GTM
   Preview Mode before publishing, browser extensions (Tag Assistant,
   dataLayer Inspector). Check: events fire on correct triggers, properties
   populate, no duplicates, works across browsers and mobile, conversions counted
   once per session, no PII leaking.
7. **Respect privacy.** Consent mode in EU/UK/CA, IP anonymization, retention
   settings, user deletion capability — collect only what a decision needs.
8. **Segment before you conclude.** Device, channel, geography, cohort. Flat
   aggregates hide device-specific regressions. Tie every reported metric to a
   business outcome — impressions without clicks or revenue is not insight.
9. **Alert on anomalies** so the next drop is caught in hours, not weeks.

## Checkpoints

- [ ] North Star and guardrail metrics defined with the decisions they inform.
- [ ] Tracking plan written before implementation (event, properties, trigger).
- [ ] Event names follow object-action, lowercase-underscore convention.
- [ ] UTM parameters standardized and documented in a shared registry.
- [ ] Implementation validated in DebugView / GTM Preview — no duplicate events.
- [ ] Conversions marked with explicit counting (once per session vs every event).
- [ ] No PII in properties; consent mode configured where required.
- [ ] Queries reproducible: totals match the platform UI; segments checked.
- [ ] Anomaly alerts configured for key segments.

## Done-when

- A validated tracking plan is live: events, naming, UTMs, and conversions all
  consistent and verified in preview/debug tooling.
- A focused dashboard exists (3–5 core metrics plus drill-downs) with segmented
  views and automated anomaly alerts.
- Every insight produced maps to a hypothesis and an owner — no report without a
  next action.

## See also

- `skills/marketing/ab-testing.md` — measuring experiments.
- `skills/marketing/cro.md` — conversion optimization that consumes this data.
- `skills/seo/seo-audit.md` — organic traffic diagnosis.
- `skills/nextjs/seo.md` — Next.js-side implementation of tags and metadata.
