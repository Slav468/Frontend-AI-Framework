---
name: pptx
description: PowerPoint automation — create, modify, and extract content from .pptx files programmatically. Generate presentations from data, templates, or markdown.
tier: extended
source: anthropics/skills
license: source-available - verify
modified: 2026-10-31
tags: [pptx, powerpoint, presentations, automation, documents, office]
categories: [documents, automation]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
    - '**/*.{ts,tsx,jsx,js,css,scss,pptx}'
alwaysApply: false
anti-patterns:
    - 'Do NOT hardcode slide layouts — use template placeholders.'
    - 'Do NOT ignore font embedding — specify fallback fonts.'
    - 'Do NOT create huge files — optimize images and limit slide count.'
examples:
    - label: 'Generate quarterly report presentation'
      input: 'JSON data with metrics, charts config, template file'
      output: 'pptx file with 15 slides: title, agenda, metrics charts, commentary, appendix'
---

# PPTX Automation

## Purpose

Programmatically create, modify, and extract content from Microsoft PowerPoint (.pptx) files.
Generate presentations from data, apply templates, batch-update existing decks, or convert between formats.

## When To Use

- Automated report generation (weekly/monthly/quarterly)
- Data-driven presentations (dashboards to slides)
- Template-based slide creation at scale
- Converting Markdown/Notion/Google Slides to PPTX
- Extracting content from existing presentations

## Key Libraries

| Library               | Language              | Best For                         |
| --------------------- | --------------------- | -------------------------------- |
| pptxgenjs             | JavaScript/TypeScript | Browser & Node, rich API         |
| python-pptx           | Python                | Data science, backend automation |
| officegen             | Node.js               | Simple generation                |
| unoconv / libreoffice | CLI                   | Format conversion                |

## Core Operations

### Create from Scratch (pptxgenjs)

```javascript
import { Presentation } from 'pptxgenjs';

const pptx = new Presentation();
pptx.defineSlideMaster({
    title: 'MY_TEMPLATE',
    background: { color: 'FFFFFF' },
    objects: [
        { placeholder: { options: { name: 'title', type: 'title' } } },
        { placeholder: { options: { name: 'body', type: 'body' } } },
    ],
});

const slide = pptx.addSlide('MY_TEMPLATE');
slide.addText('Quarterly Report', { placeholder: 'title' });
slide.addText('Q1 2024 Results', { placeholder: 'body' });

await pptx.writeFile({ fileName: 'report.pptx' });
```

### Add Charts from Data

```javascript
slide.addChart(
    'bar',
    [
        { name: 'Revenue', labels: ['Jan', 'Feb', 'Mar'], values: [100, 120, 140] },
        { name: 'Expenses', labels: ['Jan', 'Feb', 'Mar'], values: [80, 85, 90] },
    ],
    { chartArea: { fill: 'F2F2F2' } },
);
```

### Modify Existing Presentation

```javascript
const pptx = new Presentation();
await pptx.loadFile('template.pptx');

const slide = pptx.slides[0];
slide.findPlaceholder('{{TITLE}}').text = 'Updated Title';
slide.findPlaceholder('{{DATE}}').text = new Date().toLocaleDateString();

await pptx.writeFile({ fileName: 'updated.pptx' });
```

### Extract Content

```javascript
// Extract all text
pptx.slides.forEach((slide, i) => {
    slide.objects.forEach((obj) => {
        if (obj.text) console.log(`Slide ${i}: ${obj.text}`);
    });
});

// Extract images
pptx.slides.forEach((slide) => {
    slide.objects
        .filter((o) => o.image)
        .forEach((img) => {
            fs.writeFileSync(`slide-${slide.slideNumber}-${img.name}.png`, img.data);
        });
});
```

## Template Patterns

### Placeholder Syntax

- `{{PLACEHOLDER}}` — Text replacement
- `{{#EACH items}}...{{/EACH}}` — Loop (with templating engine)
- `{{#IF condition}}...{{/IF}}` — Conditional

### Master Slides

- Define layouts once, reuse across slides
- Placeholders for: title, body, footer, logo, slide number
- Color schemes and fonts defined in master

## Best Practices

- Template-first — Design in PowerPoint, automate data injection
- Font handling — Embed fonts or specify web-safe fallbacks
- Image optimization — Compress before inserting, use appropriate formats
- File size — Monitor output size, split large presentations
- Version control — Track template changes, not generated files

## Anti-patterns

- Do NOT hardcode slide layouts — use template placeholders
- Do NOT ignore font embedding — specify fallback fonts
- Do NOT create huge files — optimize images and limit slide count
- Do NOT manually edit generated PPTX — regenerate from template

## Checkpoints

- [ ] Slide master layouts match the desired template
- [ ] Charts and tables render data correctly
- [ ] Images are high-resolution (300dpi for print)
- [ ] Speaker notes are set (if needed)
- [ ] Animation effects are appropriate, not distracting
- [ ] Accessibility: alt text, readable contrast, no color-only indicators

## Done-when

- Generated .pptx opens without corruption in PowerPoint/LibreOffice
- All slides render correctly with proper layout and content
- Document is accessible (alt text on all images, valid heading structure)
- No manual cleanup needed after generation

## Combines With

- `documents/pdf` for PDF export
- `documents/docx` for Word document generation
- `automation/prototype` for presentation prototyping
- `markdown/docs` for Markdown to PPTX conversion
