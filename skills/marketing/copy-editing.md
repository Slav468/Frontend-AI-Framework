---
name: Copy Editing
description: Improve existing marketing copy through focused editing passes — clarity, voice, benefits, proof, specificity, emotion, and risk removal — plus a multi-persona expert scoring gate for high-stakes pages. For copy that exists and needs to get better, not be rewritten.
tier: extended
tags:
  - marketing
  - copy
  - editing
category: marketing
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/general.yml]
globs:
  - '**/*.{md,txt,ts,tsx,jsx,js,json}'
alwaysApply: false
anti-patterns:
  - "Do NOT rewrite what editing can fix — the job is enhancing the core message, not replacing it; preserve the author's voice."
  - "Do NOT fix everything in one pass — single unfocused reviews miss what sequential single-dimension sweeps catch."
  - "Do NOT change a message with no reason attached — every edit states what it fixes and why."
  - "Do NOT edit high-stakes copy (pricing, launch, landing pages) without the expert-panel gate — one perspective misses what three to five catch."
examples:
  - label: 'Landing page sweep'
    input: 'Existing landing page, bounce-heavy, "reads fine to me" from the team'
    output: 'Seven sweeps: So What pass adds "which means…" bridges to three feature lists; Prove It flags "trusted by thousands"; Specificity replaces "save time" with "save 4 hours weekly". Expert panel (copywriter, UX writer, customer persona, strategist) iterates all scores to 7+.'
  - label: 'Quick pass on an email'
    input: 'Newsletter draft, low stakes, needs a fast look'
    output: 'Word-level sweep only: intensifiers cut, "utilize"→"use", passive voice flipped, subject line sharpened; full panel skipped as disproportionate.'
---

# Copy Editing

Good copy editing enhances rather than replaces. Each pass focuses on one
dimension because issues hide when you try to fix everything at once — and each
edit carries a reason. Brand voice and customer language come from
`context/product-marketing.md`; read it before editing anything customer-facing.

## When To Use

- Reviewing or polishing copy that already exists (pages, emails, ads, sales
  pages) — especially "this reads awkwardly", "too wordy", "sharpen this".
- Refreshing outdated content: stale stats, drifted voice, declining traffic.
- QA before shipping high-stakes copy (pricing pages, launch emails).

## When NOT To Use

- Writing new copy from scratch — use `skills/marketing/copywriting.md`; come
  back here once a draft exists.
- Structural or strategic page changes (layout, offer, funnel) — use
  `skills/marketing/cro.md`.
- Deciding what content to create — use
  `skills/marketing/content-strategy.md`.

## The Seven Sweeps

Run sequentially; after each sweep, spot-check that earlier ones still hold.

1. **Clarity** — confusing structures, unclear pronouns, jargon, buried points.
   Verify one main idea per section and that copy speaks to "you".
2. **Voice and tone** — shifts between casual and corporate, inconsistent
   personality, word choices off-brand. Read aloud to hear the breaks.
3. **So What** — every claim must answer "why should I care?". Features get a
   "which means…" bridge to a real outcome; assertions that can't be bridged are
   candidates for cutting.
4. **Prove It** — flag "trusted by thousands", "industry-leading", and any
   results claim without specifics. Add testimonials with names, data, case
   references — or soften the claim.
5. **Specificity** — replace vague verbs and round numbers: "save time" →
   "save 4 hours every week"; "many customers" → "2,847 teams". Content that
   cannot be made specific is probably filler.
6. **Heightened emotion** — paint the before-state, use sensory language and
   micro-stories; emotion serves the message, never manipulation.
7. **Zero risk** — near CTAs: list every hesitation (cost, effort, privacy,
   "what happens next") and answer it — guarantee, free trial, "cancel anytime",
   clear next step.

## Expert panel gate (high-stakes copy)

Assemble 3-5 personas matching the copy type (e.g. landing page: conversion
copywriter, UX writer, target-customer persona, brand strategist). Each scores
1-10 with specific critiques; revise lowest scores first; iterate until every
persona scores 7+ and the panel averages 8+. Always for launch copy, pricing
pages, high-traffic landing pages; recommended for email sequences and sales
pages; skip for blog posts and minor edits.

## Quick-pass checks

Cut intensifiers (very, really, incredibly), filler (just, actually, basically),
"in order to" → "to". Replace inflate-words: utilize → use, leverage → use,
robust → strong, seamless → smooth. Sentences: one idea, front-loaded, ≤25 words
usually. Paragraphs: one topic, 2-4 sentences for web.

Common problems → fixes: wall of features → "which means…" bridges; corporate
speak → "how would a human say this?"; buried CTA → make it obvious, early,
repeated; no proof → specific numbers or testimonials; mixed audiences → pick
one and write to them.

## Content refresh

Pages decay — outdated stats, stale examples, drifted voice. When traffic
declines or the product changed: sweep for stale data first, then run the seven
sweeps against the current voice. Refresh beats rewrite when the structure and
message still hold.

## Checkpoints

- [ ] `context/product-marketing.md` voice and customer language applied.
- [ ] All seven sweeps run in order with re-checks after each.
- [ ] Every claim passes "so what?" and carries proof or gets softened.
- [ ] Vague claims quantified (numbers, timeframes) or removed as filler.
- [ ] CTA zones swept for friction and unanswered objections.
- [ ] High-stakes copy passed the expert panel (all personas ≥7, average ≥8).
- [ ] Each edit has a stated reason; author's voice preserved.
- [ ] Refresh candidate: staleness of data checked before style sweeps.

## Done-when

- Copy has been through the applicable sweeps with edits documented per sweep —
  or the quick-pass checks for low-stakes pieces.
- Expert panel gate satisfied for pricing/launch/landing copy.
- A final clean pass finds no new issues, and the author owns the result.

## See also

- `skills/marketing/copywriting.md` — drafting before editing.
- `skills/marketing/marketing-psychology.md` — why specific edits convert.
- `skills/marketing/cro.md` — page-level optimization beyond copy.
- `skills/marketing/ab-testing.md` — testing copy variants.
