---
name: Format Markdown
description: Create and edit Markdown files so they render correctly everywhere — correct block spacing, headings, fences, lists, tables, links; find and fix broken Markdown structure before saving.
tags:
  - markdown
  - quality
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

```text
Wrong (list glued to paragraph):

Report:
- item one;
- item two.

Right:

Report:

- item one;
- item two.
```

- Indent child items consistently (2–4 spaces under `*`/`-`; align to first
  character of parent marker, at least to its first space).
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

- `**bold**`, `_italic_`; don't nest emphasis in emphasis.
- Quotes: `>` per level; each level separated properly:

```text
> First level
>
> > Second level
```

- Escape literal `*`, `_`, `` ` ``, `<`, `[` characters with `\` when they must
  render literally.

### Links, images, tables

- Links `[text](url)`; internal references relative (`../context/stack.md`);
  wrap file paths in backticks when not linking.
- Images `![alt](url)`; alt text required.
- Tables: header row, `| --- |` separator, pipes aligned; no multi-line cell
  content — move it out to a list or section.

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
6. If repo validators exist (e.g. `scripts/mdcheck.js`), run them before done.

## Constraints

- Never change the meaning or content of prose/code while formatting.
- Do not convert Setext to ATX (or vice versa) mid-file — respect one style.
- Do not remove intentional hard line breaks (two trailing spaces).
- Keep relative links resolvable; do not invent targets.
- Respect frontmatter: never break the `---` delimiters or YAML validity.

## Output

Report:

- files edited and issues found by rule class (spacing/headings/lists/fences);
- important decisions (e.g. kept a Setext heading);
- verification performed (validators, re-render check);
- remaining risks (content the fixer deliberately did not touch).
