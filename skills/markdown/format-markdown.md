---
name: Format Markdown
description: Create and edit Markdown files so they render correctly everywhere — correct block spacing, headings, fences, lists, tables, links; find and fix broken
Markdown structure before saving.
tags:
  - markdown
  - quality
tier: extended
---

# Format Markdown

## Purpose

Produce and repair Markdown documents that are structurally valid and render
identically on GitHub, editors and static-site generators. The skill is based on
the common Markdown authoring guide and the official specifications
(CommonMark, GitHub Flavored Markdown) plus widely adopted lint rules
(markdownlint MD001–MD059).

## When To Use

Use when a task requires **creating, editing or fixing `.md` files** — writing
docs, editing READMEs, reformatting legacy Markdown, or when rendered output of
a document looks wrong (lists glued to text, un-highlighted code, broken tables).

In this framework pair it with:

- `rules/general/markdown.md` — short always-on rules;
- `docs/markdown-style.md` — project style guide;
- `/write-markdown` and `/write-docs` commands for full-document authoring.

## Core Rules

### Blocks and spacing

Blank lines separate block-level elements. Without them a list, quote or fence
merges into the surrounding paragraph and stops rendering as intended.

- One blank line **before and after** every heading (MD022).
- One blank line **between** a paragraph and a following list (MD032).
- One blank line **around** fenced code blocks (MD031).
- No more than one consecutive blank line inside prose (MD012).
- End the file with exactly one newline (MD047). Do not leave trailing
  blank lines at EOF.

### Paragraphs and line breaks

- A new paragraph = empty line between two lines of text.
- A single newline inside a paragraph is soft; for a hard break use two
  trailing spaces (`␣␣`) or a trailing backslash `\`.

### Headings

- Exactly one `#` H1 per file — the document title.
- Increase levels one step at a time; never skip (`#` → `###`) (MD001).
- Don't put content on the heading line; keep heading bodies non-empty (MD018).
- Pick ATX (`#`) or Setext (`===`) style once per file.

```text
# Document title

## Section

Text.

### Sub-section

Text.
```

### Lists

- Bullets `-` or `*`; ordered `1.` — pick one marker style per list (MD004).
- Never mix `-` and `1.` in the same list level.
- Separate a list from the preceding paragraph with a blank line; otherwise
  items become part of that paragraph.

```markdown
Wrong (list glued to paragraph):

Report:

- item one;
- item two.

Right:

Report:

- item one;
- item two.
```

- Nested items indent **two** spaces. Three and four are Markdown-legal but
  fail markdownlint's MD007, and this repository writes two.
- Continuation lines of an item (wrapped text, sub-lists, code) must be indented
  to be part of the item.

### Code and data

- Inline: `` `code` `` — also use backticks for paths, commands, identifiers.
- Fenced blocks over indented ones; always label code/YAML/JSON with a language.

````text
```ts
export const cn = (...xs: string[]) => xs.filter(Boolean).join(' ');
```
````

- Every opening fence must close; fences may not contain their own fence except
  via a longer delimiter (4+ backticks).
- Never edit lines inside a fenced block when fixing surrounding layout — a
  blank-line fix must not change code content.

### Emphasis, quotes, escapes

- `**bold**`, `_italic_`; bold italic is `**_both_**`. Pick one marker per type
  and keep it for the whole file — MD049 and MD050 check emphasis and strong
  separately, so a lone `***word***` can satisfy one and break the other.
- Escape `*`, `_`, `` ` ``, `<`, `[` and `|` with `\` when they must render
  literally.
- Quotes: `>` per level; each level separated properly:

```text
> First level
>
> > Second level
```

### Links, images, tables

- Links `[text](url)`; internal references relative
  (`../context/stack.md`) and the target must exist [MD057].
- Link text names its target — never "here" or "this link" [MD059]. An anchor
  must match the heading slug exactly [MD051]. A bare URL goes in angle
  brackets [MD034].
- Wrap a file path in backticks when you are not linking it.
- Images `![alt](url)`; alt text required [MD045].
- Tables: header row, `| --- |` separator, at least three hyphens per column
  [MD055]; one blank line before the table or it will not render [MD058]; no
  multi-line cell content — move it out to a list or section. Column count
  must match the header [MD056].
- Aligning the pipes is a house convention, not a Markdown requirement, but
  keeping it makes the raw source readable in a diff.
- Horizontal rules: one style per file [MD035].

```text
| Layer   | Purpose   |
| ------- | --------- |
| rules/  | always-on |
| skills/ | on demand |
```

## Workflow

1. Read the target file fully; note frontmatter, H1 and fenced blocks.
2. Identify violations: missing blank lines around blocks, skipped heading
   levels, mixed markers, unclosed fences, misaligned tables, missing EOF
   newline.
3. Edit the smallest slice only — do not reflow unrelated content.
4. Re-check balance after edits: every fence closed, list indentation intact,
   table columns aligned.
5. Verify: one H1, headings nest without skips, all fenced blocks labelled,
   file ends with a single newline.
6. If repo validators exist (e.g. `scripts/lint-markdown.js`), run them before done.

## Constraints

- Never change the meaning or content of prose/code while formatting.
- Do not convert Setext to ATX (or vice versa) mid-file — respect one style.
- Do not remove intentional hard line breaks (two trailing spaces).
- Keep relative links resolvable; do not invent targets.
- Respect frontmatter: never break the `---` delimiters or YAML validity.

## Checkpoints

- Every fenced block closed and labelled; heading levels ascend without skips;
  one H1 per file.
- Blank line present around every block (headings, lists, fences, tables).
- Marker styles consistent per file/type; list nesting indented two spaces.
- Relative links and anchors resolve; tables have matching column counts.
- File ends with exactly one newline; no trailing whitespace.

## Done-when

- `node scripts/lint-markdown.js` (or the repo's Markdown validator) passes on the
  edited file, and a rendered preview (GitHub-flavoured) shows the document
  exactly as intended — with prose and code content byte-identical to before
  the formatting pass.

## Output

Report:

- files edited and issues found by rule class (spacing/headings/lists/fences);
- important decisions (e.g. kept a Setext heading);
- verification performed (validators, re-render check);
- remaining risks (content the fixer deliberately did not touch).
