---
name: Churn Prevention
description: Reduce voluntary and involuntary churn — cancel flows with exit surveys and dynamic save offers, proactive retention from usage risk signals, and dunning for failed payments. For teams losing subscribers or building the systems that prevent it.
tier: extended
tags:
  - marketing
  - retention
  - churn
category: marketing
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/general.yml]
globs:
  - '**/*.{md,txt,ts,tsx,jsx,js,json}'
alwaysApply: false
anti-patterns:
  - "Do NOT hide the cancel button or add guilt-trip steps — easy cancellation is mandated in many jurisdictions (FTC Click-to-Cancel) and hidden flows breed resentment and bad reviews."
  - "Do NOT show the same offer for every reason — a discount won't save someone who isn't using the product; match offer to reason."
  - "Do NOT discount 50%+ to save an account — deep discounts train customers to cancel-and-return for deals; 20-30% for 2-3 months is the ceiling."
  - "Do NOT ignore involuntary churn — failed payments are 30-50% of total churn and the most recoverable part."
examples:
  - label: 'Cancel flow from scratch'
    input: 'Instant-cancel settings page, monthly churn 7%, no reason data'
    output: 'Trigger → one-question exit survey (5-8 reasons, most common first) → dynamic offer per reason (too expensive = 25% off 3 months; not using it = 2-month pause; missing feature = roadmap + timeline) → clear confirmation → win-back email path. Target save rate 25-35%.'
  - label: 'Involuntary churn fix'
    input: 'Payment failures silently cancelling accounts'
    output: 'Dunning stack: card-expiry alerts at 30/15/7 days, smart retries (24h, 3d, 5d, 7d — soft declines only), 4-email dunning sequence with direct update links, hard cancel at day 10 with reactivation path. Benchmark: 50-60% overall recovery.'
---

# Churn Prevention

Two churn types need different machinery: **voluntary** (customer chooses to
cancel — cancel flows, save offers, exit surveys) and **involuntary** (payment
fails — dunning, smart retries, card updaters). Voluntary is typically 50-70% of
total churn; involuntary is 30-50% but far easier to fix.

## When To Use

- Building a cancel flow from scratch, optimizing save rates on an existing one,
  or setting up dunning.
- Monthly churn is too high (targets: <2% B2B, <5% B2C monthly).
- Adding proactive retention: health scores, risk signals, interventions.

## When NOT To Use

- Win-back email sequences after someone already left — that is lifecycle email
  work; coordinate with the post-cancel step here.
- In-app upgrade prompts — use `skills/marketing/paywalls.md`.
- Plan structure and annual discounts as a churn lever — use
  `skills/marketing/pricing.md`.

## Cancel flow

Structure: **Trigger → Survey → Dynamic offer → Confirmation → Post-cancel**.

Exit survey: one question, single-select with optional free text, 5-8 reasons
max, most common first (review quarterly), "help us improve" framing — not
"why are you leaving?".

Match the offer to the reason:

| Reason | Primary offer | Fallback |
|---|---|---|
| Too expensive | 20-30% off for 2-3 months | Downgrade to lower plan |
| Not using it enough | Pause 1-3 months | Onboarding help session |
| Missing a feature | Roadmap + timeline | Workaround guide |
| Switching to competitor | Comparison + discount | Feedback session |
| Technical issues | Immediate support escalation | Credit + priority fix |
| Temporary / seasonal | Pause | Temporary downgrade |
| Business closed | No offer — let go gracefully | — |

Offer economics: show dollar savings, not just percentages; time-limit the offer;
pausers reactivate 60-80% of the time but pauses beyond 3 months rarely return;
route top-MRR accounts (10-20%) to personal outreach instead of automated offers.
UI rules: "continue cancelling" always visible, one primary + one fallback offer,
customer name and account data used where available.

## Proactive retention

The best save happens before anyone clicks Cancel. Risk signals: logins down
50%+ (2-4 weeks pre-cancel), key-feature usage stops, support tickets spike then
stop, billing-page visits rise, seats removed, data export initiated (critical —
days before cancel), NPS below 6. Simple health score (0-100) weighted ~30%
logins / 25% feature usage / 15% support sentiment / 15% billing / 15%
engagement; <40 = critical = personal outreach. Interventions: usage drop >50%
for two weeks → help email; 14 days no login → re-engagement with product
updates; NPS detractor → personal follow-up within 24h; annual renewal in 30
days → value recap.

## Involuntary churn: dunning

Stack: **pre-dunning → smart retry → dunning emails → grace period → hard
cancel**. Pre-dunning: expiry alerts at 30/15/7 days, backup payment method
prompt, card-updater services (cut hard declines 30-50%). Retries: 24h, 3d, 5d,
7d — soft declines only (insufficient funds); hard declines go straight to
"update your card"; prefer retrying on the day of the month the payment originally
succeeded. Email sequence at day 0/3/7/10: friendly alert → reminder →
"account pauses in 3 days" → final warning. Direct payment-update link, show
what they lose, never blame the customer, plain text beats designed templates.
Benchmarks: soft-decline recovery 70%+ (good), hard-decline 40%+, overall 60%+.

## Metrics

Monthly churn <2% B2B / <5% B2C; net revenue churn negative; cancel-flow save
rate 25-35%; offer acceptance 15-25%; dunning recovery 50-60%. Segment by
channel, plan, tenure (30/60/90 days), and reason. Test one variable at a time
via `skills/marketing/ab-testing.md`. A "saved" customer who churns 30 days
later wasn't saved — track saved-cohort LTV.

## Checkpoints

- [ ] Churn split measured: voluntary vs. involuntary share.
- [ ] Cancel flow implements all five steps; cancel is easy to find.
- [ ] Exit survey ≤8 reasons, single question, common reasons first.
- [ ] Offer-to-reason mapping implemented, not one blanket discount.
- [ ] Discount depth ≤30% and time-limited; pauses capped at 3 months.
- [ ] Risk signals and health score defined; interventions assigned to thresholds.
- [ ] Pre-dunning, retry schedule, and 4-email sequence configured.
- [ ] Save rate, acceptance rate, recovery rate, and saved-cohort LTV tracked.

## Done-when

- Cancel flow and dunning stack live (or the optimization plan for the existing
  one is written), with reason data flowing and offers mapped.
- Proactive retention thresholds named with owners.
- Metrics baselines recorded against the benchmarks above.

## See also

- `skills/marketing/paywalls.md` — the upgrade side of the same funnel.
- `skills/marketing/pricing.md` — plan structure that drives the reasons.
- `skills/marketing/ab-testing.md` — testing flow variations rigorously.
- `skills/marketing/analytics.md` — wiring churn signal events.
