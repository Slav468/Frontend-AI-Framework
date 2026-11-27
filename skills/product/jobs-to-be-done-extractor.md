---
name: Jobs-to-be-Done Extractor
description: Read a folder of custdev transcripts and interview notes and extract structured Jobs-to-be-Done statements with verbatim evidence quotes and cross-file frequency counts. Output is a prioritized JTBD map with confidence labels, ready for roadmap and prioritization work.
tier: extended
tags:
  - research
  - jtbd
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
  - "Do NOT invent jobs from product ideas — every JTBD statement must trace to a quote in the source files."
  - "Do NOT cluster by surface wording — 'it's hard to export' and 'I wish I could get data out' are the same job, not two."
  - "Do NOT let quote count inflate confidence — confidence comes from distinct files, not from how often one respondent said it."
  - "Do NOT skip single-source signals — list them as potential blind spots instead of silently dropping them."
examples:
  - label: 'Custdev notes to JTBD map'
    input: 'A folder of 8 interview transcripts (.md/.txt) from customer development calls'
    output: 'A map of 3-10 JTBD statements in canonical form, ranked by file count with High/Medium/Low confidence, verbatim evidence per job, and a Patterns & Gaps section.'
  - label: 'Single transcript'
    input: 'One interview note provided instead of a folder'
    output: 'JTBD statements extracted but all labeled Low-confidence with an explicit note that frequency analysis is not applicable on a single source.'
---

# Jobs-to-be-Done Extractor

## Purpose

Convert raw customer development material into a ranked map of underlying
motivations. A JTBD map gives roadmap and prioritization sessions evidence
instead of the loudest voice in the room: each job is a canonical statement
backed by verbatim quotes and a confidence label derived from how many
independent sources support it.

## When To Use

- A folder of custdev transcripts, interview notes or open-ended survey
  responses needs structuring before planning work.
- Preparing for a roadmap or prioritization session that should rest on
  evidence.
- The user says: extract jobs to be done, JTBD from interviews, synthesize
  custdev notes.

## When NOT To Use

- Persona cards instead of jobs — use
  `skills/product/user-persona-synthesizer.md`.
- Broad synthesis of feedback into themes and insights beyond jobs — use
  `skills/product/user-feedback-synthesizer.md`.
- Collecting the interviews in the first place — use
  `skills/product/customer-research.md`.

## Extraction method

1. **Validate input.** Count and read the `.md`/`.txt` files; skip and note
   empty or unreadable ones. One file only means every statement is
   Low-confidence — say so up front. In transcripts, read respondent turns and
   skip interviewer questions.
2. **Extract motivation signals.** Explicit goals ("I'm trying to…"),
   recurring frustrations ("I hate when…"), workarounds, desired outcomes
   ("it would be great if…"). Tag each signal with its source file and quote.
   Skip files that contain only metadata or only numeric ratings — flag them
   and continue.
3. **Cluster by motivation.** Group signals that share an underlying job, not
   similar phrasing. Aim for 3-10 statements; merge when homogeneous, keep
   distinct when genuinely different.
4. **Formulate canonically.** Every statement follows
   `When [situation], I want to [motivation], so I can [outcome].`
5. **Score and rank.** Count distinct supporting files and total supporting
   quotes. Confidence: High = 3+ files, Medium = 2 files, Low = 1 file. Sort
   by file count descending, ties broken by quote count.

## Output shape

A markdown JTBD map with:

- **Table** — `#`, JTBD statement, frequency (`N files / M quotes`),
  confidence, source files.
- **Evidence** — per job, verbatim quotes attributed to their files.
- **Patterns & Gaps** — recurring themes (3+ files) with filenames, and
  single-source signals listed as potential blind spots. This section is
  present even when empty ("None identified").
- **Notes** — files processed, files skipped with reasons, confidence scale.

## Checkpoints

- [ ] Input files counted; empties and quantitative-only files flagged, not
      silently absorbed
- [ ] Every JTBD statement in canonical `When… I want… so I can…` form
- [ ] Evidence quotes verbatim, attributed to source files
- [ ] Confidence assigned by distinct file count only
- [ ] Patterns & Gaps section present, including single-source blind spots
- [ ] Mixed-language input noted if detected

## Done-when

- The JTBD map is ranked, confidence-labeled and every job has evidence
- Nothing was fabricated: removing the source files would leave no jobs
- Single-source signals surfaced as research candidates rather than dropped
- The output fits directly into a roadmap or prioritization discussion

## See also

- `skills/product/user-persona-synthesizer.md` — persona cards from the same
  transcripts.
- `skills/product/user-feedback-synthesizer.md` — broader insight report
  beyond jobs.
- `skills/product/customer-research.md` — where the interview material comes
  from and how to gather more.
- `skills/marketing/product-marketing.md` — target-audience and jobs sections
  of the shared context doc.
