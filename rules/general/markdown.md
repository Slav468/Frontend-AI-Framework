# Markdown (always-on)

Short, always-applicable Markdown rules. Syntax reference:
`docs/markdown-basics.md`. Style and examples: `docs/markdown-style.md`.
Rendered reference for every element: `docs/markdown-reference.md`.

Rule IDs in brackets are [markdownlint](https://github.com/DavidAnson/markdownlint/blob/v0.41.1/doc/Rules.md)
rules; `scripts/mdcheck.js` enforces the structural subset of them.

## Structure

- One `#` H1 per document [MD025]; it is the title.
- Headings nest without skipping a level [MD001]; at most H6.
- Exactly one blank line above and below every heading [MD022].
- No more than one consecutive blank line [MD012].

## Blocks

- One blank line before and after a fenced block, a list and a table
  [MD031, MD032, MD058].
- Every fence names a language for code and data [MD040]. A fence containing
  a fence uses a longer delimiter.
- Use fenced blocks, never indented ones [MD046], and one fence character per
  file [MD048].
- Tables need a header row, a `| --- |` separator, and at least three hyphens
  per column [MD055, MD056]. Every row keeps the header's column count.
- Horizontal rules are one style per file [MD035]; `***` is what the reference
  uses.
- A blank line starts a new paragraph. Inside one, a line break needs two
  trailing spaces or a trailing backslash.
- No hard tabs, except in `go` and `make` blocks where a tab is the indentation.
- No trailing whitespace, and exactly one newline at end of file [MD047].

## Inline

- One emphasis style and one strong style per file [MD049, MD050]. The reference
  uses `_italic_` and `**bold**`; bold italic is `**_both_**`.
- Inline code for identifiers, paths and commands.
- Escape a character that would otherwise be markup with a backslash.
- Images need alt text [MD045]; use an empty alt only when decorative.

## Lists

- One bullet marker per file [MD004]; ordered steps use `1.` [MD029].
- Nested items indent **two** spaces [MD007].
- Task items are `- [ ]` open and `- [x]` done [MD030]. A bullet that begins
  with a link is not a task item.
- Do not use emphasis in place of a heading [MD036].

## Links

- Relative paths for internal references [MD057].
- The link text names its target — never "here" or "this link" [MD059].
- An anchor must match the heading slug exactly [MD051].
- Bare URLs go in angle brackets [MD034].

## Editing

- Edit the smallest slice; do not reflow untouched content.
- Re-read the edited block before calling it done.
- Run `node scripts/mdcheck.js` and `npm run validate`.

## Where we differ from the defaults

- **Aligned table columns** are a house convention. Markdown does not require
  it, and `mdcheck` checks column count rather than padding.
- **Inline HTML is allowed.** `mdcheck` verifies that paired tags balance.
- **Task items** accept only `[ ]`, `[x]` and `[X]`.
- **A fence without a language** is an error for every block, including
  examples that show plain text — use `text`.
