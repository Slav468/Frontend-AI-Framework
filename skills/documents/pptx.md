---
name: pptx
description: PowerPoint automation — generate data-driven decks from templates, batch-update existing presentations, and extract content. Use for report decks, dashboards-to-slides and format conversions.
tier: extended
tags: [pptx, powerpoint, documents, automation, reports, presentations]
categories: [documents, automation]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
  - '**/*.{ts,tsx,jsx,js,css,scss,pptx}'
alwaysApply: false
anti-patterns:
  - 'Do NOT hand-build slide layouts in code — define a slide master with
     placeholders and let slides consume it.'
  - 'Do NOT skip font embedding or fallbacks — missing fonts reflow every
     slide on the recipient's machine.'
  - 'Do NOT hand-edit a generated deck — change the template or data and
     regenerate; hand edits die at the next regeneration.'
examples:
  - label: 'Quarterly report deck'
    input: 'JSON metrics + chart config + template file'
    output: '15 slides from the template: title, agenda, metric charts,
      commentary, appendix'
---

# PPTX Automation

## Purpose

Create, update and read PowerPoint decks from code: data-driven report
generation from a slide master, chart insertion, batch updates of existing
decks, and content extraction.

## When To Use

- Recurring report decks (weekly/monthly/quarterly)
- Data-driven presentations: dashboard numbers to slides
- Template-based slide creation at scale
- Extracting text or images from existing decks

## Method

1. **Choose the tool by environment.** `pptxgenjs` (JS/TS, browser and Node,
   rich API) for generation; `python-pptx` for backend/data workflows;
   LibreOffice/unoconv CLI for format conversion.
2. **Define the slide master once.** Layouts, placeholders (title, body,
   footer, logo, slide number) and the color/font scheme live in the master;
   slides only fill placeholders.
3. **Charts come from data ranges.** Add charts with explicit category and
   value series so a data refresh re-renders without touching the deck.
4. **Keep assets disciplined.** Compress images before inserting, embed
   fonts or declare web-safe fallbacks, watch the output size — split a
   deck that grows beyond a shareable file.
5. **Round-trip check.** Open the deck in PowerPoint and LibreOffice: layouts
   resolve, charts render, nothing needs manual repair.

## Checkpoints

- [ ] Slide master carries layouts, placeholders and theme; slides only fill it
- [ ] Charts and tables render the real data ranges
- [ ] Fonts embedded or fallbacks declared
- [ ] Images compressed; output size shareable
- [ ] Alt text, readable contrast, no color-only indicators

## Done-when

- The deck opens without corruption in PowerPoint and LibreOffice
- Every slide renders from the template with correct data
- Regeneration from the same data is idempotent

## See also

- `skills/documents/pdf.md` — PDF export of the deck
- `skills/documents/docx.md` — the written report alongside it
- `skills/ui/theme-factory.md` — consistent deck theming
