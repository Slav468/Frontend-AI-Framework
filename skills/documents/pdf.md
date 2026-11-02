---
name: pdf
description: PDF automation — create, read, modify, and extract content from PDF files. Generate reports, fill forms, merge/split documents, and convert between formats.
tier: extended
source: anthropics/skills
license: source-available - verify
modified: 2026-10-31
tags: [pdf, documents, automation, reports, forms, generation, extraction]
categories: [documents, automation]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
    - '**/*.{ts,tsx,jsx,js,css,scss,pdf}'
alwaysApply: false
anti-patterns:
    - "Do NOT treat PDF as editable layout — it's a final-form format."
    - 'Do NOT ignore font embedding — subset fonts to reduce size.'
    - 'Do NOT skip accessibility — tagged PDF, alt text, reading order.'
examples:
    - label: 'Generate invoice PDF from template'
      input: 'HTML template + JSON invoice data'
      output: 'PDF with filled data, embedded fonts, print-ready'
---

# PDF Automation

## Purpose

Programmatically work with PDF files — generate from templates, extract text/data, fill forms, merge/split, convert formats, and ensure accessibility compliance.

## When To Use

- Automated report/invoice generation
- Form filling and processing
- Document assembly from multiple sources
- Archival with PDF/A compliance
- Accessibility remediation

## Key Libraries

| Library                    | Language      | Best For                      |
| -------------------------- | ------------- | ----------------------------- |
| `pdf-lib`                  | TypeScript/JS | Creation, modification, forms |
| `pdf-parse`                | Node.js       | Text extraction               |
| `pdf2json`                 | Node.js       | Structured extraction         |
| `puppeteer` / `playwright` | Node.js       | HTML → PDF (best rendering)   |
| `pdfmake`                  | JS            | Declarative PDF generation    |
| `PyPDF2` / `pymupdf`       | Python        | Backend processing            |
| `iText`                    | Java/.NET     | Enterprise, PDF/A             |

## Core Operations

### Generate from HTML (Best Fidelity)

```javascript
const puppeteer = require('puppeteer');

const browser = await puppeteer.launch();
const page = await browser.newPage();
await page.setContent(htmlTemplate, { waitUntil: 'networkidle0' });
await page.pdf({
    path: 'output.pdf',
    format: 'A4',
    printBackground: true,
    margin: { top: '20mm', right: '15mm', bottom: '20mm', left: '15mm' },
    preferCSSPageSize: true,
});
await browser.close();
```

### Create with pdf-lib (Programmatic)

```javascript
const { PDFDocument, rgb, StandardFonts } = require('pdf-lib');

const pdfDoc = await PDFDocument.create();
const page = pdfDoc.addPage([595, 842]); // A4
const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

page.drawText('Invoice #12345', { x: 50, y: 750, size: 24, font });
page.drawText(`Date: ${new Date().toLocaleDateString()}`, {
    x: 50,
    y: 720,
    size: 12,
    font,
});

// Add table
const tableData = [
    ['Item', 'Qty', 'Price'],
    ['Widget A', '2', '$10.00'],
];
// ... draw table rows

const pdfBytes = await pdfDoc.save();
fs.writeFileSync('invoice.pdf', pdfBytes);
```

### Fill Forms

```javascript
const form = pdfDoc.getForm();
form.getTextField('customer_name').setText('John Doe');
form.getTextField('email').setText('john@example.com');
form.getCheckBox('terms_accepted').check();
form.updateFieldAppearances(); // Required for visibility
```

### Merge/Split

```javascript
const mergedPdf = await PDFDocument.create();
for (const file of pdfFiles) {
    const srcPdf = await PDFDocument.load(fs.readFileSync(file));
    const pages = await mergedPdf.copyPages(srcPdf, srcPdf.getPageIndices());
    pages.forEach((page) => mergedPdf.addPage(page));
}
```

### Extract Text

```javascript
const pdf = require('pdf-parse');
const data = await pdf(fs.readFileSync('document.pdf'));
console.log(data.text); // All text
console.log(data.numpages);
console.log(data.info); // Metadata
```

## Accessibility (Tagged PDF)

```javascript
// With pdf-lib (limited) or use Adobe/axesPDF for full tagging
// Key requirements:
- Logical reading order (structure tree)
- Alt text for images (/Alt in figure tags)
- Heading tags (H1-H6)
- Table headers (TH) and scope
- Form field tooltips (/TU)
- Language declaration (/Lang)
- Bookmarks for navigation
```

## PDF/A for Archival

```javascript
// PDF/A-2b compliance
// - All fonts embedded (subsetted)
// - No encryption
- No external references
- Metadata (XMP) with conformance
- Color profiles (ICC)
```

## Anti-patterns

- Do NOT treat PDF as editable layout — it's a final-form format
- Do NOT ignore font embedding — subset fonts to reduce size
- Do NOT skip accessibility — tagged PDF, alt text, reading order
- Do NOT use PDF for web content — HTML is better for screen reading
- Do NOT assume extraction preserves structure — PDF is lossy

## Checkpoints

- [ ] HTML renders faithfully in headless browser (puppeteer/playwright)
- [ ] Fonts are embedded (subsetted) to reduce file size
- [ ] Print margins and page size are correct
- [ ] Accessibility tags are present (structure tree, alt text, language)
- [ ] PDF/A compliance checks pass (if archival)
- [ ] Form fields are interactive (if fillable forms)

## Done-when

- Output PDF is valid and verifiable with a PDF reader
- All embedded fonts display correctly
- Accessibility requirements are met (tagged PDF where required)
- File size is reasonable and optimized

## Combines With

- `documents/docx` for Word document generation
- `documents/pptx` for presentation generation
- `automation/prototype` for PDF prototyping
- `api/file-upload` for handling PDF uploads
