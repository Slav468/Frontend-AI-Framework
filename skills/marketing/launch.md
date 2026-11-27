---
name: Launch Strategy
description: Plan a product or feature launch — a readiness gate, five phased releases from internal to full, channel strategy across owned/rented/borrowed, and Product Hunt execution. Launch is a phased process that builds momentum, not a single day.
tier: extended
tags:
  - marketing
  - launch
  - gtm
category: marketing
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/general.yml]
globs:
  - '**/*.{md,txt,ts,tsx,jsx,js,json}'
alwaysApply: false
anti-patterns:
  - "Do NOT stay in Stealth Mode — endless private polishing means the product never ships and nobody learns you exist."
  - "Do NOT slip every launch date for 'just one more feature' — cut scope to SLC (Simple, Lovable, Complete) and launch that."
  - "Do NOT treat a launch as one announcement — a single-day splash without owned-channel capture evaporates in 48 hours."
  - "Do NOT rely on rented platforms alone — algorithms shift and organic reach can fall from 20% to under 2%; every rented touchpoint must funnel to owned channels."
examples:
  - label: 'SaaS v1 readiness check'
    input: 'Team debating whether to launch or add two more features first'
    output: 'SLC gate: it does one clearly-defined thing, a target user would choose it, that one thing is whole (no stubs) → launch-ready; more features = "Just One More Feature" territory, ship now and start Phase 1 internal launch.'
  - label: 'Product Hunt launch'
    input: 'Small team, first PH launch, modest existing audience'
    output: 'Pre-launch: relationships with communities and influencers, tagline/visuals/demo video polished, team briefed for all-day engagement. Day: respond to every comment, direct traffic to signups. After: convert PH visitors to email list, follow up with everyone who engaged.'
---

# Launch Strategy

The best companies launch again and again — every feature is an attention
opportunity. A strong launch gets the product into users' hands early, learns
from real feedback, and compounds momentum across phases instead of betting on
one day.

## When To Use

- Preparing to release something publicly: new product, major feature, beta,
  early access.
- Choosing launch phases, timing, and the announcement mix.
- Planning a Product Hunt launch or a post-launch momentum plan.

## When NOT To Use

- Routine minor updates — changelog and release notes suffice; use
  `skills/documents/changelog-narrator.md` or
  `skills/documents/release-notes-generator.md`.
- Ongoing content marketing after the dust settles — use
  `skills/marketing/content-strategy.md`.
- Pricing decisions for the thing being launched — use
  `skills/marketing/pricing.md`.

## Readiness gate: SLC

Two failure modes kill launches from opposite ends: **Stealth Mode** (polishing
forever in private) and **"Just One More Feature"** (scope creep until the launch
never comes). The antidote is SLC — Simple, Lovable, Complete (Jason Cohen):

- **Simple** — does one clearly-defined thing, done well.
- **Lovable** — a target user would choose to use it, not endure it.
- **Complete** — a whole experience for that one thing, no glaring stubs.

Pass the gate before running phases. Polishing past the bar = Stealth Mode, ship.
Adding scope = cut back to SLC.

## Five phases

1. **Internal** — recruit friendly users one-on-one, validate core functionality,
   iron out usability gaps. Prototype, not production-perfect.
2. **Alpha** — landing page with early-access signup, announce it exists, invite
   users individually; MVP working in production.
3. **Beta** — work the early-access list, tease the problem you solve, recruit
   friends/investors/influencers to test and share.
4. **Early access** — leak details (screenshots, GIFs, demos), gather usage data
   and incentivized feedback; expand in batches of 5-10% or under an
   "early access" frame.
5. **Full** — self-serve signups open, charging if not already, GA announcement
   across all channels: email, in-app, banner, blog, social, Product Hunt.

## ORB channels

- **Owned** (email, blog, podcast, community) — compounds over time, no
  algorithm risk; start with 1-2 and make every other channel feed them.
- **Rented** (social, app stores, YouTube, Reddit) — speed, not stability; pick
  1-2 where the audience lives and drive traffic to owned assets.
- **Borrowed** (guest content, collaborations, speaking, influencer gifting) —
  instant credibility via someone else's audience; be proactive: pitch win-win
  collaborations, use audience-overlap tools, set up affiliate incentives.

The pattern from the classics: Superhuman built demand through owned
relationships (invite-only waitlist + 30-minute live demos); Notion funneled
Twitter/Reddit virality into email onboarding; TRMNL's gifted unit to a YouTuber
turned into 500K+ views and $500K+ sales — attention only counts once it becomes
an owned relationship.

## Product Hunt

Worth it for early-adopter reach; not magic. Before: build relationships,
optimize the listing (tagline, visuals, short demo), study past winners, provide
value in communities before pitching. On the day: all-day event, respond to every
comment, route traffic to signups. After: follow up with everyone who engaged and
convert PH visitors into email subscribers.

## Post-launch and ongoing

Immediate: onboarding email sequence, announcement folded into the regular
roundup, comparison pages against competitors, site sections updated, optional
interactive demo. Then keep momentum: stagger further releases instead of
shipping everything at once. Size the marketing to the update — major = full
campaign; medium = segmented email + in-app banner; minor = changelog only
(`skills/documents/feature-announcement-writer.md` for announcement copy). Even
small changelog entries signal active development and build confidence.

## Checkpoints

- [ ] SLC gate passed and documented (Simple / Lovable / Complete).
- [ ] Launch phase plan written: which of the five phases, what each achieves.
- [ ] Owned channels established first (email list, blog, community).
- [ ] Rented channel plan = 1-2 platforms, each funneling to owned capture.
- [ ] Borrowed opportunities listed (podcasts, collaborations, influencers) with
      outreach owners.
- [ ] Product Hunt prepared end-to-end if used (assets, supporters, all-day
      staffing).
- [ ] Launch-day checklist ready: email, blog, social, in-app, banner, tracking.
- [ ] Post-launch sequence planned: onboarding emails, roundup inclusion,
      comparison pages, next announcement staggered.

## Done-when

- A phased launch plan exists with the readiness gate passed, channel strategy
  mapped to ORB, and launch-day plus post-launch checklists complete.
- Every planned touchpoint names its capture path into an owned channel.
- The next launch moment after this one is already identified.

## See also

- `skills/marketing/copywriting.md` — launch page and announcement copy.
- `skills/marketing/marketing-psychology.md` — waitlists, exclusivity, FOMO.
- `skills/documents/feature-announcement-writer.md` — announcement drafts.
- `skills/social/social.md` — launch-day social execution.
- `skills/marketing/popups.md` — in-app announcement surfaces.
