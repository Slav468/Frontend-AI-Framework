---
name: pdf
description: PDF automation — generate print-ready documents from HTML or code, fill AcroForms, merge/split, and extract text. Use for invoices, reports, archival output and form processing.
tier: extended
tags: [pdf, documents, automation, reports, forms, generation, extraction]
categories: [documents, automation]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
  - '**/*.{ts,tsx,jsx,js,css,scss,pdf}'
alwaysApply: false
anti-patterns:
  - 'Do NOT draw text with raw coordinates for layout-heavy documents — render
     HTML through a headless browser and let CSS do pagination.'
  - 'Do NOT forget `updateFieldAppearances()` after filling form fields — the
     values exist in the model but render empty.'
  - 'Do NOT extract text as truth from scanned PDFs — without a text layer it
     is an OCR problem, not an extraction problem.'
examples:
  - label: 'Invoice generation'
    input: 'Order data as JSON'
    output: 'A4 invoice rendered from an HTML template with brand styles and
      page margins'
  - label: 'Form filling'
    input: 'AcroForm PDF + customer record'
    output: 'Filled PDF with visible field values and a flattened copy'
---

# PDF Automation

## Purpose

Produce and process PDFs from code: print-faithful generation from HTML,
programmatic creation, AcroForm filling, merge/split assembly and text
extraction.

## When To Use

- Automated invoices, certificates and report exports
- Filling and processing form PDFs
- Assembling one document from many sources
- Text/data extraction from existing PDFs

## Method

1. **Pick the generation path by fidelity need.** Layout-heavy documents →
   headless browser (`puppeteer`/`playwright`) rendering an HTML template
   with `printBackground` and page margins; simple programmatic output →
   `pdf-lib`; declarative documents → `pdfmake`; backend batch → PyPDF2/
   pymupdf.
2. **Fill forms through the form API.** Set text fields, check boxes, then
   call `updateFieldAppearances()`; produce a flattened copy when the
   recipient must not edit fields.
3. **Merge and split by copying pages.** Assemble a new document and copy
   page indices from sources — never re-encode content you only need to
   carry over.
4. **Extract with awareness of the PDF's nature.** `pdf-parse` works when a
   text layer exists; scanned pages need OCR and extraction quality must be
   verified against a sample.
5. **Verify visually.** Open the output — fonts embedded, backgrounds
   printed, margins and page breaks as designed.

## Checkpoints

- [ ] Generation path chosen for the layout complexity actually present
- [ ] Forms: fields set AND appearances updated; flattened copy where needed
- [ ] Merge/split preserves source page fidelity
- [ ] Extraction spot-checked against the source document
- [ ] Fonts embedded; print backgrounds enabled where the design needs them

## Done-when

- Output renders identically in Acrobat, browser and print preview
- Filled forms show values in every viewer
- The pipeline handles the real document set without manual fixes

## See also

- `skills/documents/docx.md` — editable Word documents from the same data
- `skills/documents/xlsx.md` — the data workbook behind the report
