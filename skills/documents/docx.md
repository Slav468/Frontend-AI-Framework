---
name: docx
description: Word document automation — create, modify, and extract content from .docx files. Generate reports, apply templates, mail merge, and convert between formats.
tier: extended
source: anthropics/skills
license: source-available - verify
modified: 2026-10-31
tags: [docx, word, documents, automation, reports, templates, office]
categories: [documents, automation]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
  - '**/*.{ts,tsx,jsx,js,css,scss,docx}'
alwaysApply: false
anti-patterns:
  - 'Do NOT hardcode formatting — use styles and template placeholders.'
  - 'Do NOT ignore pagination — test page breaks in generated output.'
  - 'Do NOT skip accessibility — heading styles, alt text, table headers.'
examples:
  - label: 'Generate contract from template'
    input: 'Template .docx with placeholders + JSON contract data'
    output: 'Filled .docx with proper styles, page breaks, table of contents'
---

# DOCX Automation

## Purpose

Programmatically create, modify, and extract content from Microsoft Word (.docx) files. Generate documents from templates,
perform mail merge, apply consistent formatting, and convert between formats.

## When To Use

- Automated document generation (contracts, reports, letters)
- Mail merge at scale
- Template-based document creation
- Converting Markdown/HTML to Word
- Extracting content from existing documents

## Key Libraries

| Library         | Language      | Best For                               |
| --------------- | ------------- | -------------------------------------- |
| `docx`          | TypeScript/JS | Modern, type-safe, browser & Node      |
| `docxtemplater` | JS            | Template-based with loops/conditionals |
| `python-docx`   | Python        | Backend, data science workflows        |
| `openxml`       | .NET          | Enterprise, complex manipulation       |
| `pandoc`        | CLI           | Format conversion (MD ↔ DOCX)          |

## Core Operations (docx library)

### Create from Scratch

```javascript
import { Document, Packer, Paragraph, TextRun, HeadingLevel } from 'docx';

const doc = new Document({
    sections: [
        {
            properties: {},
            children: [
                new Paragraph({ text: 'Report Title', heading: HeadingLevel.TITLE }),
                new Paragraph({
                    text: 'Executive Summary',
                    heading: HeadingLevel.HEADING_1,
                }),
                new Paragraph({ children: [new TextRun('This report covers...')] }),
                new Paragraph({ text: 'Metrics', heading: HeadingLevel.HEADING_2 }),
            ],
        },
    ],
});

const buffer = await Packer.toBuffer(doc);
fs.writeFileSync('report.docx', buffer);
```

### Tables with Data

```javascript
import { Table, TableRow, TableCell, WidthType } from 'docx';

const rows = data.map(
    (item) =>
        new TableRow({
            children: [
                new TableCell({ children: [new Paragraph(item.name)] }),
                new TableCell({ children: [new Paragraph(item.value)] }),
                new TableCell({ children: [new Paragraph(item.change)] }),
            ],
        }),
);

const table = new Table({
    rows: [
        new TableRow({
            children: ['Metric', 'Value', 'Change'].map(
                (h) =>
                    new TableCell({ children: [new Paragraph({ text: h, bold: true })] }),
            ),
        }),
        ...rows,
    ],
    width: { size: 100, type: WidthType.PERCENTAGE },
});
```

### Template with Placeholders (docxtemplater)

```javascript
const Docxtemplater = require('docxtemplater');
const PizZip = require('pizzip');

const content = fs.readFileSync('template.docx', 'binary');
const zip = new PizZip(content);
const doc = new Docxtemplater(zip, { paragraphLoop: true, linebreaks: true });

doc.render({
    company: 'Acme Corp',
    date: new Date().toLocaleDateString(),
    items: [
        { name: 'Service A', price: 1000 },
        { name: 'Service B', price: 2000 },
    ],
    total: 3000,
});

const buf = doc.getZip().generate({ type: 'nodebuffer' });
fs.writeFileSync('output.docx', buf);
```

### Template Syntax

```txt
{#items}          // Loop start
{name} - {price}  // Variable
{/items}          // Loop end

{#if condition}   // Conditional
  Content
{/if}
```

### Extract Content

```javascript
import { Document } from 'docx';

const doc = new Document(fs.readFileSync('input.docx'));
doc.paragraphs.forEach((p) => {
    console.log(p.text); // Paragraph text
});

doc.tables.forEach((table) => {
    table.rows.forEach((row) => {
        console.log(row.cells.map((c) => c.text).join(' | '));
    });
});
```

## Styling Best Practices

### Use Styles, Not Direct Formatting

```javascript
// ✅ Good — uses style
new Paragraph({ text: 'Heading', style: 'Heading1' });

// ❌ Bad — direct formatting
new Paragraph({
    children: [new TextRun({ text: 'Heading', bold: true, size: 32 })],
});
```

### Define Styles in Template

- Create `.docx` template with all styles
- Reference styles by name in code
- Ensures consistency across generated docs

## Accessibility

- **Heading styles** — Use Heading 1-6, not bold text
- **Alt text** — Set on images: `image.description = 'Chart showing...'`
- **Table headers** — Mark header row, use `TableCell` with `tableHeader: true`
- **List styles** — Use numbered/bulleted list styles
- **Language** — Set document language: `doc.settings.lang = 'en-US'`

## Anti-patterns

- Do NOT hardcode formatting — use styles and template placeholders
- Do NOT ignore pagination — test page breaks in generated output
- Do NOT skip accessibility — heading styles, alt text, table headers
- Do NOT mix template logic with data — keep templates clean

## Checkpoints

- [ ] Document structure uses semantic heading levels (Heading 1-6)
- [ ] Styles are referenced by name, not direct formatting
- [ ] Alt text is set on all images
- [ ] Table headers are marked with tableHeader: true
- [ ] Pagination and page breaks are tested
- [ ] Document language is set

## Done-when

- Generated .docx opens without corruption
- All styles, formatting, and structure render correctly
- Document is accessible (screen-reader friendly, proper reading order)
- No manual edits needed after generation

## Combines With

- `documents/pdf` for PDF export
- `documents/pptx` for presentation generation
- `markdown/docs` for Markdown to DOCX conversion
- `automation/prototype` for document prototyping
