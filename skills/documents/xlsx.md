---
name: xlsx
description: Excel automation — create, read, modify, and analyze .xlsx files. Generate reports, process data, apply formulas, charts, and formatting programmatically.
tier: extended
source: anthropics/skills
license: source-available - verify
modified: 2026-10-31
tags: [xlsx, excel, spreadsheets, automation, data, reports, formulas, charts]
categories: [documents, automation, data]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
    - '**/*.{ts,tsx,jsx,js,css,scss,xlsx,csv}'
alwaysApply: false
anti-patterns:
    - "Do NOT use Excel as a database — it's not ACID compliant."
    - 'Do NOT hardcode cell references — use named ranges or structured tables.'
    - 'Do NOT ignore number formatting — locale affects display.'
examples:
    - label: 'Generate monthly sales report'
      input: 'Sales data array + template with formulas and charts'
      output: 'Formatted .xlsx with pivot tables, charts, conditional formatting'
---

# XLSX Automation

## Purpose

Programmatically work with Microsoft Excel (.xlsx) files — generate reports, process data, apply formulas, create charts,
apply conditional formatting, and handle large datasets efficiently.

## When To Use

- Automated financial/operational reports
- Data import/export pipelines
- Template-based report generation
- Data analysis with formulas and pivot tables
- Converting between CSV, JSON, and Excel

## Key Libraries

| Library          | Language      | Best For                                |
| ---------------- | ------------- | --------------------------------------- |
| `exceljs`        | TypeScript/JS | Full-featured, streaming, formulas      |
| `xlsx` (SheetJS) | JS            | Lightweight, fast, broad format support |
| `openpyxl`       | Python        | Data science, pandas integration        |
| `pandas`         | Python        | Analysis → Excel export                 |
| `epplus`         | .NET          | Enterprise, performance                 |

## Core Operations (exceljs)

### Create Workbook with Data

```javascript
const ExcelJS = require('exceljs');

const wb = new ExcelJS.Workbook();
const ws = wb.addWorksheet('Sales Report');

// Headers
ws.addRow(['Month', 'Revenue', 'Expenses', 'Profit']);
ws.getRow(1).font = { bold: true };
ws.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF2563EB' },
};

// Data with formulas
const data = [
    ['Jan', 10000, 6000, { formula: 'B2-C2', result: 4000 }],
    ['Feb', 12000, 6500, { formula: 'B3-C3', result: 5500 }],
    ['Mar', 11000, 6200, { formula: 'B4-C4', result: 4800 }],
];
data.forEach((row) => ws.addRow(row));

// Totals row
const totalRow = ws.addRow([
    'Total',
    { formula: 'SUM(B2:B4)' },
    { formula: 'SUM(C2:C4)' },
    { formula: 'SUM(D2:D4)' },
]);
totalRow.font = { bold: true };

// Number formatting
ws.getColumn(2).numFmt = '#,##0.00';
ws.getColumn(3).numFmt = '#,##0.00';
ws.getColumn(4).numFmt = '#,##0.00';

await wb.xlsx.writeFile('sales-report.xlsx');
```

### Add Charts

```javascript
const chart = ws.addChart(
    'column',
    {
        title: { text: 'Monthly Profit' },
        style: { fill: { type: 'solid', color: { argb: 'FF2563EB' } } },
    },
    'A6',
); // Position

chart.addSeries({
    name: 'Profit',
    categories: 'A2:A4',
    values: 'D2:D4',
});
```

### Conditional Formatting

```javascript
ws.addConditionalFormatting({
    ref: 'D2:D4',
    rules: [
        {
            type: 'cellIs',
            operator: 'greaterThan',
            formulae: ['0'],
            style: { font: { color: { argb: 'FF059669' } } },
        },
        {
            type: 'cellIs',
            operator: 'lessThan',
            formulae: ['0'],
            style: { font: { color: { argb: 'FFDC2626' } } },
        },
    ],
});
```

### Pivot Tables (Data Model)

```javascript
// exceljs has limited pivot support; use openpyxl for full features
// Or create pivot source data and instruct users to refresh
```

### Read/Modify Existing

```javascript
const wb = new ExcelJS.Workbook();
await wb.xlsx.readFile('existing.xlsx');

const ws = wb.getWorksheet('Data');
ws.eachRow((row, rowNumber) => {
    if (rowNumber > 1) {
        const revenue = row.getCell(2).value;
        row.getCell(5).value = revenue * 1.1; // 10% projection
    }
});

await wb.xlsx.writeFile('updated.xlsx');
```

### Streaming for Large Files

```javascript
// Write streaming (low memory)
const wb = new ExcelJS.stream.xlsx.WorkbookWriter({ filename: 'large.xlsx' });
const ws = wb.addWorksheet('Data');

for (let i = 0; i < 100000; i++) {
    ws.addRow([i, `Item ${i}`, Math.random() * 1000]);
    if (i % 1000 === 0) await ws.commit();
}
await wb.commit();
```

### Read Streaming

```javascript
const wb = new ExcelJS.stream.xlsx.WorkbookReader('large.xlsx', {
    entries: 'emit',
});
for await (const worksheet of wb) {
    for await (const row of worksheet) {
        // Process row without loading entire file
    }
}
```

## Data Processing Patterns

### Import from CSV/JSON

```javascript
// CSV → XLSX
const wb = new ExcelJS.Workbook();
await wb.csv.readFile('data.csv');
await wb.xlsx.writeFile('data.xlsx');

// JSON → XLSX
const ws = wb.addWorksheet('Data');
ws.addRows(jsonData); // Array of objects
```

### Export to CSV/JSON

```javascript
// XLSX → CSV
await wb.csv.writeFile('output.csv');

// XLSX → JSON
const data = [];
ws.eachRow((row, rowNum) => {
    if (rowNum > 1) data.push({ id: row.getCell(1).value, name: row.getCell(2).value });
});
```

## Anti-patterns

- Do NOT use Excel as a database — it's not ACID compliant
- Do NOT hardcode cell references — use named ranges or structured tables
- Do NOT ignore number formatting — locale affects display
- Do NOT store sensitive data in Excel without encryption
- Do NOT create circular formula references

## Checkpoints

- [ ] Column headers are marked as table headers (thead)
- [ ] Data types are correct (numbers, dates, booleans — not strings)
- [ ] Cell references in formulas are absolute ($A$1) where needed
- [ ] Number formats are set (currency, dates, percentages)
- [ ] Column widths are auto-fit or explicitly set
- [ ] Large datasets are streamed (not loaded entirely into memory)

## Done-when

- Generated .xlsx opens without corruption in Excel/LibreOffice
- All data is present and correctly typed
- All formulas calculate to the expected results
- File size is reasonable

## Combines With

- `documents/pdf` for PDF export
- `documents/docx` for Word report generation
- `api/create-api-service` for data APIs
- `automation/prototype` for spreadsheet prototyping
