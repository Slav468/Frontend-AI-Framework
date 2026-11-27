---
name: Content Strategy
description: Plan what content to produce — pillars, topic clusters, prioritization scoring, and the editorial calendar balance between searchable and shareable work. Decides what gets created and why; writing individual pieces is downstream.
tier: extended
tags:
  - marketing
  - content
  - strategy
category: marketing
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/general.yml]
globs:
  - '**/*.{md,txt,ts,tsx,jsx,js,json}'
alwaysApply: false
anti-patterns:
  - "Do NOT plan content nobody asked for — every topic must trace to customer research, search demand, or a competitive gap."
  - "Do NOT chase every platform with fresh native posts — one flagship piece repurposed everywhere beats thin effort scattered thin; rented channels throttle you overnight."
  - "Do NOT let shareable content crowd out searchable — search is the foundation; the 60/30/10 split exists for a reason."
  - "Do NOT skip distribution planning at creation time — a piece written without standalone subheads and liftable stats has no distribution kit."
examples:
  - label: 'First content plan for a SaaS blog'
    input: 'New blog, ICP is freelance designers, product is client collaboration'
    output: 'Pillars from product (client collaboration), audience (designer workflows), search volume; 60% searchable use-case posts ("project management for designers"), 30% shareable, 10% experiments; ideas scored on the 40/30/20/10 rubric.'
  - label: 'Prioritizing a backlog of ideas'
    input: '20 topic ideas, limited writer capacity'
    output: 'Score each on customer impact (40%), content-market fit (30%), search potential (20%), resources (10%); rank, ship top-scoring first, log the rest against pillars.'
---

# Content Strategy

Content is brand surface area: every published piece is a new entry point where a
stranger can discover you, and pieces compound into doorways working 24/7. Treat
each piece like a product launch — plan, ship, and promote with the same intent.

## When To Use

- Deciding what content to create: pillars, clusters, and the calendar.
- Prioritizing a topic backlog against business value and search demand.
- Balancing searchable vs. shareable work and planning distribution.

## When NOT To Use

- Writing an individual piece — use `skills/marketing/copywriting.md`, or
  `skills/marketing/research-to-content-brief.md` to turn research into a brief
  first.
- Technical or on-page SEO of existing pages — use `skills/seo/seo-audit.md`.
- Social-channel specifics and atomization mechanics — use
  `skills/social/social.md`.
- A launch moment for a product or feature — use `skills/marketing/launch.md`.

## Searchable vs. shareable

Every piece must be searchable, shareable, or both — prioritize in that order.

- **Searchable** captures existing demand: target a specific keyword or question,
  match intent exactly, keywords in title/headings/URL, comprehensive coverage,
  and structured enough for AI/LLM discovery (`skills/seo/ai-seo.md`).
- **Shareable** creates demand: a novel insight, original data, or a
  counterintuitive take people share to look smart.

Types: use-case content ("[persona] + [use-case]"), hub-and-spoke clusters
(hub first, then spokes; `/blog` is fine for most sites — custom structures only
for major layered topics), template libraries, thought leadership, data-driven
original research, expert roundups, case studies
(Challenge → Solution → Results → Learnings).

Link-earning reality: statistics/data roundups earn ~4.25x links relative to
their page share; original research ~0.8x. Curating stats is citation
infrastructure — and citable one-liners are what LLMs lift. Pair any original
research with your own stat-roundup page.

## Pillars and buyer-stage mapping

3-5 core topics the brand will own, sourced from product, audience needs, search
volume, and competitor gaps. Map topics to buyer stages with modifiers:

- Awareness: "what is", "how to", "guide to"
- Consideration: "best", "vs", "alternatives"
- Decision: "pricing", "reviews", "demo"
- Implementation: "templates", "tutorial", "setup"

## Ideation sources

Keyword exports (clusters, intent, quick wins = low competition + decent volume +
relevance), sales-call transcripts (questions → FAQs, objections → proactive
content, verbatim language), survey themes (30%+ mention = high priority), forum
research (Reddit/Quora/HN — FAQs, misconceptions, debates), competitor content
gaps, and sales/support inputs. Customer research feeds this:
`skills/product/customer-research.md` and
`skills/product/user-feedback-synthesizer.md`.

## Prioritization scoring

Score 1-10 per factor, weight, sum: customer impact (40%), content-market fit
(30%), search potential (20%), resource requirements (10%). Rank and build the
top first.

## Calendar and distribution

Split: **60% searchable / 30% shareable / 10% experimental** — a starting ratio,
not a law; new blogs over-index searchable, category leaders push shareable.

Create once, distribute twice: build distribution hooks into the piece at
creation time (subheads that stand alone as posts, modular sections, pull-quotes
and stats pre-selected for graphics). Route attention borrowed → rented → owned:
guest/podcast audiences for reach, social for engagement, email/blog/community
for conversion — the only durable asset. ~90% of effort on channels you don't
own is the classic failure mode; every upstream channel should funnel to owned.

Per-format discipline: blog posts get 10 title options before drafting and ~5
editing passes; video hooks are scripted first; one email = one idea; podcast
episodes are designed to be atomized. For launch-day distribution playbooks see
`skills/marketing/launch.md`.

## Checkpoints

- [ ] 3-5 pillars defined with rationale tying each to product and audience.
- [ ] Every candidate topic traces to research, search data, or a competitor gap.
- [ ] Ideas scored on the 40/30/20/10 rubric and ranked.
- [ ] Calendar split (60/30/10) agreed and visible in the plan.
- [ ] Buyer-stage keywords mapped for decision-stage topics.
- [ ] Distribution plan exists per piece (channels, repurposing, owned-asset goal).
- [ ] AI-discoverability considered: structured content, citable stats, brand
      consistency (`skills/seo/ai-seo.md`).
- [ ] `context/product-marketing.md` consulted for ICP and voice.

## Done-when

- A content strategy exists: pillars, priority topics with type/keyword/stage and
  the research backing each, plus a cluster map.
- The calendar balance and per-piece distribution plan are written down, not
  implied.
- Writers know the next three pieces and why they outrank the rest.

## See also

- `skills/marketing/copywriting.md` — writing the pieces.
- `skills/marketing/research-to-content-brief.md` — research notes → brief.
- `skills/seo/content.md`, `skills/seo/ai-seo.md` — on-page and AI visibility.
- `skills/social/social.md` — atomization and channel execution.
- `skills/marketing/launch.md` — launch-day distribution playbook.
