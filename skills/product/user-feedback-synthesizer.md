---
name: User Feedback Synthesizer
description: Synthesize interview transcripts, support tickets and survey responses (.md/.txt/.csv) into a prioritized insight report — themes ranked by distinct sources, verbatim evidence quotes, prioritized insights and open questions. Output saved as feedback-insights-YYYY-MM-DD.md.
tier: extended
tags:
  - research
  - feedback
  - synthesis
  - analytics
category: product
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/general.yml]
globs:
  - '**/*.{md,txt,ts,tsx,jsx,js,json}'
alwaysApply: false
anti-patterns:
  - "Do NOT rank themes by total mentions — one loud user repeated five times is not a trend; rank by distinct source files."
  - "Do NOT paraphrase evidence quotes — the report's value is exact wording attributed to its source file."
  - "Do NOT promote single-file signals into themes — they belong under Open Questions as unconfirmed research candidates."
  - "Do NOT hide split signals — a theme with both complaints and praise gets both perspectives, flagged, not averaged."
examples:
  - label: 'Support tickets into insight report'
    input: 'A folder of 12 support ticket exports (.csv) and 5 interview notes (.md)'
    output: 'feedback-insights-YYYY-MM-DD.md with an executive summary, themes ranked by source count with Pain/Desire/Compliment/Confusion types, a prioritized insights table, verbatim evidence and open questions.'
  - label: 'Conflicting feedback'
    input: 'Feedback where some users love the new dashboard and others hate it'
    output: 'The theme flagged as a split signal with both perspectives described, and a research question asking which segments hold which view.'
---

# User Feedback Synthesizer

## Purpose

Convert scattered feedback — interviews, tickets, survey responses — into one
prioritized insight report that a product team can act on. Themes are ranked
by how many independent sources support them, every claim carries verbatim
evidence, and what remains unknown is written down as open questions instead
of being assumed.

## When To Use

- A batch of user interviews, support tickets or survey responses needs
  analysis into recurring themes.
- Deciding what to fix, build or communicate next requires evidence, not
  anecdotes.
- The user says: synthesize feedback, analyze user interviews, feedback
  report.

## When NOT To Use

- Clustering interviews specifically into persona cards — use
  `skills/product/user-persona-synthesizer.md`.
- Extracting JTBD statements for roadmap work — use
  `skills/product/jobs-to-be-done-extractor.md`.
- Metrics and usage data rather than qualitative feedback — use
  `skills/marketing/analytics.md`.

## Method

1. **Collect input.** Accept `.md`, `.txt` and `.csv` files. For CSV, treat
   each row as one feedback item using content columns (headers like
   "comment", "feedback", "response"); note the columns used. Unsupported
   formats (.docx, .pdf) stop with a convert-first message. Fewer than 3
   sources: process, but note that findings may reflect individual opinions.
2. **Extract atomic signals.** Four types: **Pain** (friction, complaint),
   **Desire** (wish, feature request), **Compliment** (satisfaction),
   **Confusion** (uncertainty, why/how questions). Record text, location and
   type; capture verbatim quotes for high-signal sentences.
3. **Cluster into themes.** A theme needs signals from 2+ sources. Name it
   descriptively ("Onboarding complexity") and assign the dominant signal
   type. Count distinct source files and total mentions separately.
4. **Rank.** Sort by distinct source count descending, mentions as tie-break.
   Single-source signals move to Open Questions, never into themes.
5. **Select evidence.** For each top theme, 1-2 representative verbatim
   quotes with their source filenames.
6. **Prioritize insights.** Convert top themes into specific statements
   ("Pain: users lose context when navigating between dashboard tabs").
   Priority: High = 3+ files, Medium = 2 files.
7. **Surface open questions.** Single-source signals, split signals, absent
   topics (e.g. no pricing feedback despite a pricing focus) and questions
   the data raises but cannot answer — phrased as research questions.

## Output shape

`feedback-insights-YYYY-MM-DD.md` (ask before overwriting an existing file):
header with counts and any caveats (large input, limited sources, mixed
languages, focus area); Executive Summary (3-5 sentences); Themes with type,
description and evidence; a Prioritized Insights table (priority, insight,
theme, sources); Open Questions; Files Processed with no-signal files listed.

## Checkpoints

- [ ] All provided files read; empties and unsupported types handled with
      explicit notes
- [ ] Signal types assigned (Pain / Desire / Compliment / Confusion)
- [ ] Themes ranked by distinct source count, not mention count
- [ ] Evidence quotes verbatim and attributed
- [ ] Split signals flagged with both perspectives included
- [ ] Open Questions contains single-source signals and knowledge gaps

## Done-when

- The report exists with summary, themes, prioritized insights, evidence and
  open questions
- No theme rests on fewer than two independent sources
- Priority levels follow the file-count rule
- A stakeholder reading only the Executive Summary gets the true top findings

## See also

- `skills/product/jobs-to-be-done-extractor.md` — job statements from the
  same material.
- `skills/product/user-persona-synthesizer.md` — persona cards when segments
  are visible in the feedback.
- `skills/marketing/churn-prevention.md` — acting on churn-related findings.
- `skills/marketing/analytics.md` — the quantitative counterpart.
