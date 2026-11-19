---
name: docx
description: Word document automation — generate, fill and extract .docx content programmatically with styles-first structure and accessibility baked in. Use for reports, contract/mail-merge generation and Word conversions.
tier: extended
tags: [docx, word, documents, automation, reports, templates, office]
categories: [documents, automation]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
  - '**/*.{ts,tsx,jsx,js,css,scss,docx}'
alwaysApply: false
anti-patterns:
  - 'Do NOT hardcode formatting — reference named styles and template
     placeholders so document-wide restyles stay one-line changes.'
  - 'Do NOT trust generated output blindly — open (or unzip) the result and
     check pagination, styles and the reading order.'
  - 'Do NOT fake headings with bold text — screen readers navigate by real
     heading styles.'
examples:
  - label: 'Generate contract from template'
    input: 'Template .docx with placeholders + JSON contract data'
    output: 'Filled .docx with named styles, page breaks and a table of contents'
---

# DOCX Automation

## Purpose

Create, fill and read .docx files from code: template-based generation, mail
merge at scale, consistent formatting, and content extraction from existing
documents.

## When To Use

- Automated document generation (contracts, reports, letters)
- Mail merge from a data source
- Markdown/HTML → Word conversion
- Extracting text or tables from existing documents

## Method

1. **Pick the tool by job, not by habit.** Programmatic authoring → `docx`
   (TS/JS); template + data with loops/conditionals → `docxtemplater`;
   backend/data-science scripts → `python-docx`; format conversion →
   `pandoc`.
2. **Templates carry the design; code carries the data.** Define styles in a
   template document, reference them by name, keep loops/conditionals in
   template placeholders (`{#items} … {/items}`) — never in hand-built runs.
3. **Fill and extract through the library API.** Render placeholder documents
   from structured data; walk paragraphs and tables to extract content from
   incoming files.
4. **Verify the artifact, not the code.** Unzip or open the generated file:
   page breaks fall where intended, styles resolve, tables have header rows.

## Checkpoints

- [ ] Semantic heading levels (Heading 1–6), no bold-as-heading
- [ ] Styles referenced by name; no direct run-level formatting in logic
- [ ] Images carry alt text; header rows marked as table headers
- [ ] Pagination checked on real content, not the sample row
- [ ] Document language set

## Done-when

- Generated file opens cleanly in Word/LibreOffice without repair prompts
- Restyling the template changes the output without code edits
- Screen-reader reading order is correct
- Generation is repeatable from the same data

## See also

- `skills/documents/pdf.md` — PDF export and forms
- `skills/documents/doc-coauthoring.md` — authoring the content itself
