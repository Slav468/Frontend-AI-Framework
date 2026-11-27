---
name: User Persona Synthesizer
description: Extract recurring user profiles from real interview transcripts and generate evidence-backed persona cards with verbatim quotes, respondent counts and synthesis notes. Works from any free-form text or markdown — no integrations or special format required.
tier: extended
tags:
  - research
  - personas
  - interviews
  - synthesis
category: product
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/general.yml]
globs:
  - '**/*.{md,txt,ts,tsx,jsx,js,json}'
alwaysApply: false
anti-patterns:
  - "Do NOT synthesize personas from anything but real interview data — hypothetical or marketing personas go through product-marketing, not this skill."
  - "Do NOT average across segments — a persona that represents everyone represents no one."
  - "Do NOT invent details to fill gaps — if the transcripts have no data on something, leave it blank."
  - "Do NOT name personas cutely ('Marketing Mary') — use a descriptive label built from the dominant pattern."
examples:
  - label: 'Ten interviews into persona cards'
    input: 'Transcripts of ten customer interviews, focus on goals and frustrations'
    output: 'A summary table of 2-4 personas with respondent counts, per-persona cards with goals, frustrations, behaviours and verbatim quotes, plus synthesis notes on overlaps, tensions and outliers.'
  - label: 'Non-interview input'
    input: 'A product spec pasted instead of interview notes'
    output: 'Stopped with an explanation that persona synthesis needs respondent voices — notes, quotes or dialogue — and what kind of content to provide.'
---

# User Persona Synthesizer

## Purpose

Turn real CustDev interviews into structured persona cards where every claim
traces back to what respondents actually said. Personas built this way are
evidence, not fiction — each carries respondent counts, verbatim quotes and an
explicit note on what the data does not cover.

## When To Use

- A batch of interview transcripts or notes needs clustering into recurring
  profiles for product docs, marketing context or roadmap work.
- The user says: synthesize personas, create personas from interviews, extract
  personas from transcripts.
- Existing personas need refreshing against new interview evidence.

## When NOT To Use

- Extracting jobs rather than whole profiles — use
  `skills/product/jobs-to-be-done-extractor.md`.
- Broad feedback synthesis across tickets and surveys — use
  `skills/product/user-feedback-synthesizer.md`.
- Collecting the interviews themselves — use
  `skills/product/customer-research.md`.

## Method

1. **Validate the input.** Interview content (pasted text or files) must be
   present. Structured data (CSV) gets a flag that raw interview text works
   better — proceed anyway. Specs, articles or minutes with no respondent
   voices: stop and say what is needed. Requests for synthetic/hypothetical
   personas: stop — this skill works from real data only.
2. **Count respondents and flag thin samples.** With 1-2 interviews, warn
   that patterns may not be representative; continue with the warning
   attached. Below 5-10 data points per segment, personas stay provisional.
3. **Extract attributes per respondent.** Role/context, goals, frustrations,
   behaviours and workarounds, vocabulary, and 1-2 verbatim key quotes. Honor
   a user-specified focus list (e.g. "goals and frustrations only").
4. **Cluster.** Group respondents sharing at least two significant attributes
   (role pattern, shared goal or shared frustration). Solo respondents become
   outliers in the notes, not forced into clusters. No clusters form — offer
   individual profiles instead. A requested persona count adjusts clustering.
5. **Name and describe.** Labels follow "The [Adjective] [Role or Archetype]"
   (e.g. "The Overwhelmed Manager") — memorable, derived from the dominant
   pattern. Profile description: 2-3 sentences on who they are, what they do,
   what they need.
6. **Build cards.** Name, respondent count (N of M), profile, goals,
   frustrations, verbatim key quotes, behaviours and workarounds, vocabulary
   patterns (omit if none).
7. **Write synthesis notes.** Overlaps across personas, tensions (contradictory
   needs between personas), gaps in coverage, outliers who fit no cluster.

## Output shape

Markdown document: header with source count, personas found and respondents
mapped; a summary table (persona, respondents, top attributes); persona cards
in order; synthesis notes last. Every persona card carries at least one
verbatim quote; all respondents appear either in a cluster or in the outliers
note.

## Checkpoints

- [ ] Input is real interview content — synthetic personas refused
- [ ] Respondents counted; low samples flagged, not hidden
- [ ] Key quotes verbatim, never paraphrased
- [ ] Every persona card has respondent count and at least one quote
- [ ] All respondents accounted for (cluster or outlier)
- [ ] Synthesis notes cover overlaps, tensions, gaps and outliers

## Done-when

- Persona cards are traceable to transcripts and consistent with them
- The summary table matches the cards and respondent counts sum within the
  total
- Tensions between personas are named, not smoothed over
- The document is ready to use in product or marketing context without
  further editing

## See also

- `skills/product/customer-research.md` — gathering and mining the interview
  material, including proxy sources when no reviews exist yet.
- `skills/product/jobs-to-be-done-extractor.md` — job statements from the
  same transcripts.
- `skills/marketing/product-marketing.md` — Personas section of the shared
  context doc.
