---
name: Paywalls and Upgrade Screens
description: Design and optimize in-app paywalls, upgrade modals, and feature gates — converting free users to paid or upselling tiers at moments when the user has already experienced value. Covers trigger points, screen structure, timing, and conversion metrics.
tier: extended
tags:
  - marketing
  - paywalls
  - monetization
category: marketing
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/general.yml]
globs:
  - '**/*.{md,txt,ts,tsx,jsx,js,json}'
alwaysApply: false
anti-patterns:
  - "Do NOT ask for the upgrade before the user has experienced real value — a paywall shown before the aha moment converts almost nobody and burns trust."
  - "Do NOT trap or pressure: hidden close buttons, guilt-trip copy, and blocking critical flows are dark patterns that cost more conversions than they buy."
  - "Do NOT repeat prompts after dismissal without a cooldown of days, not hours — annoyance signals are conversion killers."
  - "Do NOT complicate the upgrade path — every extra step between the paywall and payment leaks revenue; pre-fill what you know."
examples:
  - label: 'Usage limit paywall'
    input: 'Freemium tool, free plan caps at 3 projects, user hits the cap'
    output: 'Screen states the limit, shows a progress bar, contrasts "Free: 3 projects | Pro: Unlimited", offers upgrade plus a non-upsell alternative (delete a project), and remembers dismissal.'
  - label: 'Trial expiration'
    input: '14-day trial, ends soon, user has created real data'
    output: 'Warnings at 7/3/1 days; expiration screen summarizes what they accomplished and what they will lose, then Continue with Pro, Remind me later, Downgrade.'
---

# Paywall and Upgrade Screen Strategy

A paywall is an ask made at the moment of experienced value. The whole discipline
is timing: after the aha moment, before frustration; never during onboarding,
never mid-flow. This covers the in-product upgrade moment — public pricing pages
are a different surface.

## When To Use

- Designing freemium → paid, trial → paid, tier upgrade, or feature upsell
  moments inside the product.
- Choosing what triggers an upgrade prompt (feature click, usage limit, trial
  end, time-based) and how often it may appear.
- Improving free → paid conversion rate or post-upgrade onboarding.

## When NOT To Use

- The public pricing page — use `skills/marketing/pricing.md` for the strategy
  and `skills/marketing/cro.md` for its conversion.
- Cancel flows and save offers — use `skills/marketing/churn-prevention.md`.
- The front-end implementation of the modal itself — use `skills/popups/modals.md`.
- Getting users to the aha moment in the first place — that is onboarding work
  upstream of any paywall.

## Trigger points

- **Feature gate** — user clicks a paid-only feature: explain why it is paid,
  show what it does, quick path to unlock, option to continue without.
- **Usage limit** — state the limit clearly, show what upgrading provides, never
  block abruptly; always offer a non-upgrade alternative (delete/downgrade).
- **Trial expiration** — early warnings at 7, 3, and 1 days; on expiration,
  summarize value received and what will be lost.
- **Time-based** — after X days of free use, a gentle reminder highlighting
  unused paid features; easy to dismiss.

Frequency rules: limit prompts per session, cool down for days (not hours) after
dismissal, track annoyance signals as a metric alongside conversion.

## Screen anatomy

1. Headline — what they get: "Unlock [Feature] to [Benefit]".
2. Value demonstration — preview, before/after, "With Pro you could…".
3. Feature comparison — key differences, current plan marked.
4. Pricing — clear, annual vs. monthly visible.
5. Social proof — customer quotes, usage counts.
6. CTA — specific and value-oriented: "Start Getting [Benefit]".
7. Escape hatch — visible "Not now" / "Continue with Free".

## Metrics

Track the funnel end to end: paywall impression rate → click-through to upgrade →
completion rate, plus revenue per user and post-upgrade churn. Test one variable
at a time with `skills/marketing/ab-testing.md`: trigger timing, headline, price
presentation, trial length, feature emphasis.

## Checkpoints

- [ ] Upgrade context identified (freemium, trial, tier, feature, usage limit).
- [ ] Trigger fires after the value moment, not during onboarding or mid-flow.
- [ ] Screen has all seven components including the escape hatch.
- [ ] Dismissal cooldown measured in days; prompts capped per session.
- [ ] Upgrade path is minimal-friction (pre-filled, in-context, few steps).
- [ ] Post-upgrade experience handled: immediate access, receipt, feature guide.
- [ ] Impression/CTA/completion/churn metrics instrumented.
- [ ] `context/product-marketing.md` consulted for what is free vs. paid and why.

## Done-when

- Paywall moments are specified with trigger, timing, screen copy, and frequency
  rules — and the aha moment they depend on is named.
- Conversion funnel metrics (impression → CTR → completion → revenue) are defined
  so the next iteration can be measured.
- No dark patterns: escape hatch visible, no guilt-trip copy, no blocked flows.

## See also

- `skills/marketing/pricing.md` — plan structure the paywall sells.
- `skills/marketing/churn-prevention.md` — post-upgrade retention and cancel flows.
- `skills/marketing/ab-testing.md` — statistically sound paywall experiments.
- `skills/popups/modals.md` — implementing the modal UI itself.
