---
name: Research to Content Brief
description: Turn a folder of raw research notes — audience observations, competitor signals, trend snippets — into a structured content brief with audience, core message, angles, differentiation, trend hooks, and recommended formats. Extraction from files, no interview needed.
tier: extended
tags:
  - marketing
  - content
  - research
category: marketing
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/general.yml]
globs:
  - '**/*.{md,txt,ts,tsx,jsx,js,json}'
alwaysApply: false
anti-patterns:
  - "Do NOT invent angles not present in the source notes — every angle carries a rationale pointing back to extracted data."
  - "Do NOT silently omit a section that had no source data — mark it 'NEEDS MANUAL INPUT' so the human knows where the brief is thin."
  - "Do NOT paraphrase away the audience's own words — verbatim pain-point language is the raw material copy needs."
  - "Do NOT proceed without inputs — no research files and no pasted notes means stop and ask, not fabricate."
examples:
  - label: 'Brief from a research folder'
    input: 'research/ with 6 files: 3 audience notes, 2 competitor teardowns, 1 trend dump; target format blog post'
    output: 'content-brief.md with audience pain points quoted, a 1-2 sentence core claim, 3 angles each tied to a source, competitor gap identified, trend hooks dated, blog-oriented formats, source coverage listing filenames.'
  - label: 'Sparse input'
    input: 'One 3-line txt file, no format hint'
    output: 'Brief still generated, sparse-files warning prepended, sections without data marked NEEDS MANUAL INPUT, source coverage shows the single file.'
---

# Research to Content Brief

Reads research notes and synthesizes them into a brief a writer can execute
without re-reading the sources. The brief lives as `content-brief.md` next to the
research (or where the user asks).

## When To Use

- A folder of `.md`/`.txt` research notes exists (audience, competitors, trends)
  and needs to become an actionable creation plan.
- Pasted research notes with type labels need structuring into a brief.
- Bridging research outputs (`skills/product/customer-research.md`,
  `skills/product/competitor-profiling.md`) into content work.

## When NOT To Use

- Planning the whole content program (pillars, calendar) — use
  `skills/marketing/content-strategy.md`; this skill produces one brief.
- Writing or editing the piece itself — use `skills/marketing/copywriting.md`
  then `skills/marketing/copy-editing.md`.
- No research exists yet — gather it first via customer research or competitor
  profiling; a brief invented from nothing is not a brief.

## Procedure

1. **Collect.** Read all `.md`/`.txt` files from the given folder (or accept
   pasted, type-labeled notes). No files and no pasted content → stop and ask.
   Unreadable files (binary, images, placeholders) → report and stop.
2. **Categorize.** Each file becomes audience notes, competitor signals, trend
   snippets, or other-context. Without labels, use keyword heuristics ("pain",
   "goal", "job" → audience; competitor names, "pricing", "compared to" →
   competitors; "trend", dates, "emerging" → trends) and note the rationale.
   Sparse files (<5 lines, bare bullets) → process but prepend a warning.
   A missing category → mark its sections "NEEDS MANUAL INPUT — no source data".
3. **Extract.** Audience: who they are, pain points, jobs to be done.
   Competitors: what they say/do, gaps they miss, differentiation openings.
   Trends: emerging topics relevant to the audience, date-stamped hooks.
   Other: any signal informing the strategy.
4. **Synthesize the core message.** One to two sentences: the central claim the
   content should make, specific — derived from pain points + differentiation,
   not generic brand messaging.
5. **Generate angles.** At least two distinct angles, each = hook + rationale
   grounded in the extracted data. Concrete, not generic ("How PMs solve X
   without Y", not "Tips for PMs"). Tune to the format hint: blog → narrative
   problem-solution; landing page → value props and objection handling; social →
   pattern interrupts and CTAs; email → subject-line hooks.
6. **Compile `content-brief.md`.** Six sections — Audience, Core Message, Content
   Angles, Competitive Differentiation, Trend Hooks, Recommended Formats — plus
   header (date, source files, target format) and a source-coverage footer
   listing which files fed which sections. Sections without data are flagged,
   never silently dropped.

## Checkpoints

- [ ] All source files read and categorized with rationale where inferred.
- [ ] Sparse-source or missing-type warnings surfaced in the brief.
- [ ] Core message is 1-2 specific sentences, not a tagline.
- [ ] ≥2 content angles, each with a data-backed rationale.
- [ ] Competitive differentiation names a concrete gap, not "we're better".
- [ ] Trend hooks carry dates and relevance notes.
- [ ] Recommended formats justified by audience + angles.
- [ ] Source coverage lists filenames per section; NEEDS MANUAL INPUT flags kept.

## Done-when

- `content-brief.md` exists with all six sections, flags for thin spots, and a
  file-level coverage map — a writer can execute it without opening the sources.
- Every claim in the brief traces to a source file or is explicitly marked for
  human input.

## See also

- `skills/marketing/content-strategy.md` — where this brief slots into the plan.
- `skills/marketing/copywriting.md` — writing from the brief.
- `skills/marketing/copy-editing.md` — editing the draft afterwards.
- `skills/product/customer-research.md` — producing the audience notes this
  skill consumes.
