---
name: Propose UX Improvements
description: Turn friction evidence into prioritized actionable UX fixes
    — quick wins separated from structural redesigns.
tags:
    - ux
tier: extended
---

# Propose UX Improvements

Convert observed friction into fixes worth building: evidence first,
impact-ranked, costed, and verifiable.

## Purpose

Stop taste-driven redesign — every proposal traces to measured pain
(drop-off, tickets, replays) with an expected gain and a price tag.

## When To Use

- A funnel step shows drop-off, support tickets, or repeated errors.
- A flow review needs concrete fixes, not vague impressions.

## Method

1. **Walk it blind** — first-time-user pass noting friction: unclear
   labels, missing feedback, hidden actions, excess steps, no undo.
2. **Check heuristics** (`rules/ui/usability.md`) — status visibility,
   error prevention, consistency, recovery paths.
3. **Attach evidence** — analytics, replays, ticket quotes. No metric,
   no proposal.
4. **Rank by impact/effort** — quick wins in one list, structural work
   in another, each with a cost estimate.
5. **Prototype the top fix** — low fidelity first; validate before code.
6. **Close the loop** — after shipping, re-measure the same metric that
   justified the fix; a shipped change whose number never moved is a
   lesson, not a win.

## Checkpoints

- Each proposal names its evidence source, not a feeling.
- Quick wins separated from redesigns with distinct costs.
- No whole-flow rewrite proposed for a single-label problem.
- Post-ship measurement planned for the top fix.

## Done-when

- Stakeholder can pick items off a costed list where every line states
  evidence, expected gain, and effort.
