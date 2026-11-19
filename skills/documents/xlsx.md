---
name: xlsx
description: Excel automation — build reports with formulas, charts and conditional formatting, convert CSV/JSON ↔ .xlsx, and process large sheets with streaming. Use for report generation and data import/export pipelines.
tier: extended
tags: [xlsx, excel, spreadsheets, automation, data, reports, formulas, charts]
categories: [documents, automation, data]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
  - '**/*.{ts,tsx,jsx,js,css,scss,xlsx,csv}'
alwaysApply: false
anti-patterns:
  - 'Do NOT hard-code computed values where a formula belongs — the recipient
     expects to audit and refresh totals in Excel.'
  - 'Do NOT load huge workbooks fully into memory — stream rows or the
     pipeline dies on real data.'
  - 'Do NOT style header rows by hand per report — build one styled template
     writer and reuse it.'
examples:
  - label: 'Monthly sales report'
    input: 'Array of monthly rows: revenue, expenses'
    output: 'Workbook with bold header, per-row profit formula, totals row,
      number formats and a column chart'
---

# XLSX Automation

## Purpose

Generate and process Excel files from code: reports with live formulas,
charts and conditional formatting; CSV/JSON ↔ Excel pipelines; large-dataset
exports that must not blow the heap.

## When To Use

- Financial/operational report generation
- Data import/export pipelines between services and Excel
- Template-based reports refreshed with new data
- Analysis hand-offs to spreadsheet users (formulas they can audit)

## Method

1. **Choose by feature need.** `exceljs` for formulas/charts/streaming;
   SheetJS (`xlsx`) for broad format reading; `openpyxl`/`pandas` for Python
   data workflows; enterprise .NET → EPPlus.
2. **Formulas stay formulas.** Emit `{ formula: 'SUM(B2:B4)' }` for derived
   values so the recipient can inspect and refresh; only final static
   snapshots should be plain numbers.
3. **Format at the column/row level.** Number formats, bold headers and
   fills belong to one styling pass over a template writer — not scattered
   per-cell calls.
4. **Stream large datasets.** Workbook streaming keeps memory flat; build
   pivot-like views in code (Excel's own pivot API support is limited) and
   leave a refreshable source sheet where a human pivot is required.
5. **Round-trip test.** Read back what you wrote — formulas resolve, formats
   survive Excel and LibreOffice.

## Checkpoints

- [ ] Derived numbers are formulas, not baked values
- [ ] Header row styled once; number formats set per column
- [ ] Charts reference explicit ranges that match the data
- [ ] Large inputs use streaming; memory stays flat
- [ ] Output re-opens in Excel and LibreOffice without repair

## Done-when

- The report opens with correct values, formats and charts
- A recipient can change one input cell and see dependent totals refresh
- The pipeline handles the production-sized dataset without memory growth

## See also

- `skills/documents/pdf.md` — print-ready export of the same report
- `skills/documents/docx.md` — narrative documents from the same data
