---
name: Changelog Narrator
description: Compare two versions of a business document and produce a structured human-readable changelog — Added, Removed, Modified — with a summary of intent and explicit assumptions. Works without git, Track Changes or CLI; made for PRDs, SOPs, contracts and strategy docs.
tier: extended
tags:
  - documents
  - changelog
  - comparison
  - review
category: documents
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/general.yml]
globs:
  - '**/*.{md,txt,ts,tsx,jsx,js,json}'
alwaysApply: false
anti-patterns:
  - "Do NOT reprint full paragraphs from both versions — describe the key shift ('timeline moved from Q2 to Q3') instead."
  - "Do NOT collapse a whole table into one Modified entry — compare rows individually and flag each change."
  - "Do NOT guess version order when filenames are ambiguous — ask which file is older."
  - "Do NOT output an empty changelog — identical documents get a single 'no changes detected' line."
examples:
  - label: 'Contract draft comparison'
    input: 'Two .md files of a service contract, old and new, order inferable from version markers'
    output: 'A changelog with a 2-3 sentence summary of intent, Added/Removed/Modified counts per section, row-level table changes, and a Notes section recording assumptions about ordering and any focus-area limits.'
  - label: 'Ambiguous versions'
    input: 'strategy-a.md and strategy-b.md with no date or version hints'
    output: 'One question — which file is the older version — before any comparison runs; the user answer recorded in the Notes section.'
---

# Changelog Narrator

## Purpose

Give non-technical readers a fast, honest answer to "what changed between
these two drafts?" — without git, Track Changes or a diff tool. The output is
a structured changelog that states what was added, removed or modified and,
more importantly, what the pattern of changes means for the document's intent.

## When To Use

- Two versions of a PRD, SOP, contract or strategy doc need a change
  walkthrough.
- A stakeholder receives an updated draft and wants the delta, not the full
  text.
- The user says: compare these two documents, what changed between versions,
  generate a changelog.

## When NOT To Use

- Generating release notes from a sprint summary — use
  `skills/documents/release-notes-generator.md`.
- Announcing a single new feature — use
  `skills/documents/feature-announcement-writer.md`.
- Maintaining a code project's CHANGELOG from commits — use the repo's git
  history and changelog conventions.

## Method

1. **Validate and order the versions.** Exactly two files (`old`, `new`);
   more than two gets a clarification. Version order comes from filename
   markers (`v1`/`v2`, `old`/`new`, `draft`/`final`, dates). Ambiguous order
   is never guessed — ask which file is older. Unreadable or binary files
   stop the run with an explanation.
2. **Segment into comparable units.** Headings become section labels;
   paragraphs under a heading compare as blocks, list items individually,
   table rows row by row. Build a section map for each document. A user
   focus area ("only Section 3") filters both maps and is noted in the
   output.
3. **Classify changes.** Align sections across versions; each unit is
   **Added** (only in the new version), **Removed** (only in the old one),
   **Modified** (present in both, content differs) or **Unchanged** (omitted
   from the output entirely). For modified units, state the key shift —
   "metric updated from 10% to 15%", "scope narrowed from 5 to 3 segments" —
   not both texts side by side. Renamed, split or merged sections are
   Modified with a "Section restructured" note. Tables are compared row by
   row, never collapsed into one entry.
4. **Write the summary.** 2-3 sentences on the scope of changes and the
   apparent intent — "timelines shifted across the board", "risks section
   significantly expanded" — referencing specific sections, not generic
   phrasing.
5. **Assemble the changelog.** Added / Removed / Modified with counts,
   skipping empty sections, followed by a Notes section recording every
   assumption: version-order inference, skipped content, focus-area limits,
   table handling.

## Checkpoints

- [ ] Exactly two files, order established or asked — never guessed
- [ ] Sections aligned by heading; units compared at the right granularity
- [ ] Each change classified Added / Removed / Modified; unchanged content
      omitted
- [ ] Modified items described as key shifts, not reprinted text
- [ ] Tables compared row by row
- [ ] Summary names intent patterns, not just counts
- [ ] Notes section records all assumptions and limits

## Done-when

- The changelog answers "what changed and why does it matter" for the target
  sections
- Identical documents produce the explicit no-changes line, not an empty
  shell
- Every assumption about ordering, scope or structure is in Notes
- A reader of the changelog alone understands the delta without opening
  either file

## See also

- `skills/documents/release-notes-generator.md` — turning sprint results
  into user-facing notes.
- `skills/documents/doc-coauthoring.md` — versioned co-authoring that makes
  such deltas smaller to begin with.
