---
name: Popup Strategy
description: Plan conversion popups, banners, and overlays at the strategy level — which type, which trigger, who sees it, how often, and what it should say. Covers timing, targeting, frequency capping, and conversion benchmarks; the actual UI implementation is out of scope here.
tier: extended
tags:
  - marketing
  - popups
  - conversion
category: marketing
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/general.yml]
globs:
  - '**/*.{md,txt,ts,tsx,jsx,js,json}'
alwaysApply: false
anti-patterns:
  - "Do NOT show a popup during onboarding, mid-flow, or repeatedly after dismissal — the interruption must be worth the context it breaks."
  - "Do NOT rely on 'show after 5 seconds' timing — 30-60 seconds or engagement signals prove the visitor is worth interrupting."
  - "Do NOT hide or disguise the close button, or use guilt-trip decline copy ('No, I don't want to save money') — borrowed attention does not excuse dark patterns."
  - "Do NOT exclude the popup from measurement — impressions, close rate, and dismissal cooldowns are the only way to know annoyance from conversion."
examples:
  - label: 'Blog newsletter capture'
    input: 'Content site, goal is newsletter signups, mostly organic traffic'
    output: 'Scroll-triggered slide-in at 50% depth, benefit headline + "no spam" subhead, single email field, once per session, 14-day dismissal cooldown. Benchmark: 2-5% of impressions convert.'
  - label: 'E-commerce first purchase'
    input: 'Shop with cart abandonment, wants discount offer'
    output: 'Entry popup with 10% off (deadline, single use), exit-intent follow-up with a different, bigger offer; exclude converted visitors and checkout pages.'
---

# Popup Strategy (Conversion)

Popups convert when three things align: the offer is worth the interruption, the
trigger proves engagement, and the frequency rules respect the visitor. This
skill owns that strategy layer — type, trigger, targeting, copy, frequency,
measurement.

## When To Use

- Planning email capture, lead magnet delivery, discount/announcement, or
  exit-intent popups and banners.
- Auditing existing popup performance (conversion, annoyance, compliance).
- Designing a multi-popup strategy with conflict rules so overlays don't stack.

## When NOT To Use

- Implementation (triggering, targeting UI) — use `skills/popups/modals.md`.
- Forms on regular pages — use `skills/marketing/cro.md`.
- Copy beyond popup headlines/CTAs — use `skills/marketing/copywriting.md`.
- In-app upgrade prompts for existing users — use
  `skills/marketing/paywalls.md` (different moment, different rules).

## Types and when each fits

- **Email capture** — single email field, specific benefit ("Get Weekly Tips",
  not "Subscribe"); optionally an incentive.
- **Lead magnet** — show what they get (preview/cover), minimal fields, instant
  delivery expectation.
- **Discount/promotion** — concrete number (10%, $20, free shipping), deadline,
  single use, easy to apply.
- **Exit intent** — acknowledge the departure, offer something different from
  the entry popup, address objections. Mobile: back-button or scroll-up
  proxies (cursor detection doesn't exist).
- **Announcement banner** — sticky top, one message, dismissable, time-limited.
- **Slide-in** — corner entry, doesn't block content; good for secondary CTAs
  and chat.

## Trigger selection

| Trigger | Signal | Best for |
|---|---|---|
| Time delay 30-60s | Proven engagement | General visitors |
| Scroll 25-50% | Content engagement | Blog, long-form |
| Exit intent | Last chance | E-commerce, lead gen |
| Click-triggered | Self-selected intent | Lead magnets, demos |
| Page count | Research/comparison behavior | Multi-page journeys |
| Behavior | High-intent segments | Cart abandonment, pricing-page visitors |

Click-triggered converts best (10%+ — the visitor asked for it); time-delayed
email capture typically lands 2-5%, exit intent 3-10%.

## Targeting and frequency rules

- Show max once per session; remember dismissals (cookie/localStorage) and wait
  7-30 days before showing again.
- Segment new vs. returning visitors; match the message to traffic source and
  page context; exclude converted users and recently dismissed.
- Never show over checkout or conversion flows.
- Multiple popups need explicit conflict rules: purpose, trigger, audience per
  popup — and how they never overlap.

## Copy and design essentials

- Headline = benefit or curiosity; subhead expands the promise and handles the
  top objection ("No spam, ever"); CTA first-person and specific ("Send Me the
  Guide" beats "Submit").
- Decline options polite, never manipulative; visible close button, click-outside
  to close, mobile = bottom sheet or centered modal, never full-screen.
- Compliance: clear consent language, no pre-checked opt-ins, keyboard and
  screen-reader accessible (Tab/Enter/Esc, focus trap). Google treats intrusive
  mobile interstitials as a ranking problem.

## Checkpoints

- [ ] Popup purpose, trigger, targeting, and frequency defined before copy.
- [ ] Trigger proves engagement (delay ≥30s, scroll, exit, click, or behavior).
- [ ] Frequency capping and dismissal cooldown configured, not "always show".
- [ ] Converted visitors, checkout flows, and recent dismissals excluded.
- [ ] Copy has benefit headline, objection-handling subhead, specific CTA.
- [ ] Close affordance obvious on desktop and mobile; no dark patterns.
- [ ] Consent language and accessibility requirements met.
- [ ] Metrics wired: impressions, conversion rate, close rate, time to close.

## Done-when

- A popup strategy exists with type, trigger, targeting, frequency, and copy —
  and conflict rules if more than one popup ships.
- Benchmarks acknowledged (email 2-5%, exit intent 3-10%) and the tracking
  events to verify them are named.
- Any UI implementation work is handed off explicitly to `skills/popups/modals.md`.

## See also

- `skills/popups/modals.md` — implementation of triggering and targeting UI.
- `skills/marketing/cro.md` — the page and form context around the popup.
- `skills/marketing/free-tools.md` — lead magnets worth promoting via popups.
- `skills/marketing/ab-testing.md` — testing popup variations.
