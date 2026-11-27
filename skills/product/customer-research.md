---
name: Customer Research
description: Uncover what customers actually think, feel and struggle with — analyze existing research assets, mine online communities, and run interviews and surveys. Grounds positioning, copy and product decisions in verbatim customer language instead of assumptions.
tier: extended
tags:
  - research
  - customers
  - voice-of-customer
  - positioning
category: product
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/general.yml]
globs:
  - '**/*.{md,txt,ts,tsx,jsx,js,json}'
alwaysApply: false
anti-patterns:
  - "Do NOT paraphrase customer quotes — verbatim language ('we were drowning in spreadsheets') is copy gold; paraphrasing destroys it."
  - "Do NOT draw messaging conclusions from fewer than 5 independent data points per segment — thin samples produce plausible fiction."
  - "Do NOT treat support tickets or review sites as representative — tickets skew toward problems, reviewers toward power users and strong opinions."
  - "Do NOT average across segments — a theme that differs by tier, role or tenure is several themes, not one."
examples:
  - label: 'Reviews and tickets into a synthesis report'
    input: 'A folder of G2 review exports and support ticket logs for a SaaS product'
    output: 'Themes ranked by frequency and intensity with verbatim quotes, confidence labels per theme, and a research gap list of what is still unknown.'
  - label: 'No existing data'
    input: 'Early-stage product, no transcripts or reviews yet'
    output: 'A mining plan for public sources matched to the ICP, then an interview and PMF-survey plan — proxy evidence is tagged provisional until first-party data arrives.'
---

# Customer Research

## Purpose

Ground every positioning, product and copy decision in what customers actually
say — not what the team assumes they say. Three complementary modes cover the
whole evidence chain: extract signal from material you already own, mine the
places customers speak in public, and go ask when nothing else answers the
question.

## When To Use

- Before positioning, pricing or launch work that would otherwise rest on
  assumptions.
- The user has raw material — transcripts, surveys, tickets, review exports —
  and wants it turned into themes, quotes or personas.
- Questions only customers can answer: why they churn, convert, or what
  triggered the search for a solution.
- Building a voice-of-customer quote bank for downstream copy.

## When NOT To Use

- Deep profile of a specific competitor's site and SEO — use
  `skills/product/competitor-profiling.md`.
- Clustering interviews directly into persona cards — use
  `skills/product/user-persona-synthesizer.md`.
- Writing copy from research that already exists — use
  `skills/marketing/copywriting.md` with the quote bank as input.

## Three research modes

1. **Analyze existing assets** — transcripts, surveys, tickets, churn notes.
   Extract pains, trigger events, desired outcomes, exact language and
   alternatives considered from each source; then cluster by theme, score
   frequency and intensity, segment findings, and flag contradictions between
   what customers say and do.
2. **Mine public signal** — communities and review sites where customers speak
   unfiltered. Match sources to the ICP (G2/Capterra and LinkedIn for B2B,
   app-store reviews and hobby subreddits for B2C, Hacker News and Discord for
   developers); record source, verbatim quote, context and sentiment for every
   find.
3. **Primary research** — interviews and surveys when no signal exists. Keep
   calls casual so answers are not performed, aim to disconfirm rather than
   validate, recruit the best customers, ladder with repeated "why", and use
   the PMF question ("how would you feel if you could no longer use…?") with
   the 40% "very disappointed" benchmark.

Mine public signal before running primary research — it tells you what to ask
and in whose words. First-party answers outrank scraped ones when they
conflict.

## Confidence labeling

Every presented insight carries a confidence level:

| Level | Criteria |
|-------|----------|
| High | 3+ independent sources, mentioned unprompted, consistent across segments |
| Medium | 2 sources, only prompted, or limited to one segment |
| Low | Single source — possible outlier, needs validation |

Weight the last 12 months more heavily; a three-year-old transcript may
describe a different product and buyer.

## Deliverables

Offer the user a choice: research synthesis report, VOC quote bank, persona
document, jobs-to-be-done map, competitive intel summary, or a research gap
analysis listing what is still unknown and how to find it.

## Checkpoints

- [ ] `context/product-marketing.md` checked first — questions already
      answered there are not re-asked
- [ ] Mode(s) established and stated before extraction begins
- [ ] All quotes captured verbatim with source and date
- [ ] Every theme carries a confidence label against the criteria above
- [ ] Sample biases (support skew, review skew, community skew) named where
      they affect conclusions
- [ ] Deliverable format agreed with the user before generating output

## Done-when

- Themes are ranked by frequency and intensity with representative verbatim
  quotes attached
- Confidence labels and known biases are visible, not buried
- Research gaps are stated explicitly instead of papered over
- The output is in a format downstream skills can consume (quote bank,
  persona, synthesis report)

## See also

- `skills/marketing/product-marketing.md` — the context doc that absorbs
  customer language and positioning findings.
- `skills/product/competitor-profiling.md` — per-competitor deep profiles.
- `skills/product/user-persona-synthesizer.md`,
  `skills/product/jobs-to-be-done-extractor.md` — structured syntheses built
  from the material this skill gathers.
- `skills/marketing/copywriting.md`, `skills/marketing/cro.md` — consumers of
  the quote bank.
