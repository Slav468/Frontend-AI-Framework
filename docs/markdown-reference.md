# Markdown Reference

Every element Markdown has, rendered live, with the rule that governs it. Use it
as a template and as a smoke test: if this file passes
`markdownlint`, a document written from it will too.

## Sources

- [gh-syntax] — what renders on GitHub, and what does not.
- [gh-tables] — pipe-table specifics.
- [md-rules] — the full markdownlint rule set this file satisfies.
- [doka] — editorial rules for Russian technical prose.
- `policies/markdown/markdown-policy.md` — this repository's binding rules.
- `rules/general/markdown.md` — the short always-on list.
- `docs/markdown-basics.md` — syntax reference with source snippets.
- `docs/markdown-style.md` — project conventions and examples.

Precedence when sources disagree: the policy wins, then this project, then GFM,
then markdownlint defaults. Where the project deviates from the defaults, the
deviations are listed at the end of the policy.

[gh-syntax]: https://docs.github.com/ru/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax
[gh-tables]: https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/organizing-information-with-tables
[md-rules]: https://github.com/DavidAnson/markdownlint/blob/v0.41.1/doc/Rules.md
[doka]: https://github.com/doka-guide/content/blob/main/docs/styleguide.md

## 1. Document skeleton

A document starts with frontmatter when it is a skill, standard, rule or
template — `name` and `description` are mandatory there and `fmcheck` rejects the
file without them. Plain documentation may omit it:

```yaml
---
name: Example
description: One or two lines saying what this file is for.
tier: extended
tags:
  - example
---
```

Then one H1, and headings that never skip a level. GFM renders H1 through H6,
and six is the maximum.

## 2. Text

A blank line starts a new paragraph. Two trailing spaces, or a trailing
backslash, forces a line break inside one.

```text
Первая строка абзаца
вторая строка — перенос по двум пробелам в конце.
Третья строка — перенос по обратному слэшу
```

Long paragraphs read badly in source and review badly in a diff. Wrap prose at
the width the surrounding documents use.

## 3. Emphasis

**bold**, _italic_, **_bold italic_**, ~~struck through~~, and `inline code`
for identifiers, paths and commands.

**_Bold italic_** keeps the two markers apart: asterisk for strong, underscore
for emphasis, which is what the two rules check independently. The skill's "do
not nest emphasis" is a style preference — combining the markers is ordinary
GFM, but nesting emphasis inside emphasis is not portable. Pick one style per
marker and keep it: markdownlint reads a file that mixes `*asterisk*` with
`_underscore_` as inconsistent.

## 4. Escaping

Backslash escapes a character that would otherwise be markup: \*not emphasis\*,
\# not a heading, \[not a link\], and a literal pipe inside a table cell is
written `\|`.

HTML entities work too — `&macr;` renders as &macr; — but the backslash is
preferred because it stays readable in plain text.

## 5. Links

Inline, relative, anchor, autolink and reference style:

- [A relative link](../policies/markdown/markdown-policy.md) — the form this
  repository requires for internal references.
- [An anchor link](#5-links) to a heading in this file.
- <https://example.com/absolute> becomes a link without extra syntax.
- <someone@example.com> becomes a mailto link.
- [A reference link][ref] keeps the prose readable when the URL is long.

[ref]: https://docs.github.com/en/get-started/writing-on-github

Never write "here" or "this link" as the text — name the target, per the Дока
style guide. An anchor must match the heading slug exactly, or it silently goes
nowhere.

## 6. Images

The image syntax is `![alt](path)` — alt text first, in square brackets, then the
path in parentheses.

The alt text is mandatory; it is read aloud by screen readers and shown when the
image fails to load. Use an empty alt for decorative images.

## 7. Lists

Bullets, ordered steps, nesting and task lists are one list family. Nested items
indent **two** spaces — that is the markdownlint default and what the rest of
this repository already does.

- A bullet.
- Another bullet.
  - A nested bullet, indented two spaces.
  - Second nested bullet.

1. First step.
2. Second step.
   1. Nested ordered item.
   2. Second nested item.

- [ ] An open task.
- [x] A finished task.

The marker style is a house rule — pick `-` or `*` and stay with it. Three
spaces nest inside a `1.` item as well as two, which is why four was once
written here; two is what the linter expects and what the repository uses.

## 8. Blockquotes and alerts

A plain quote, then nested one level:

> A quoted line.
>
> > A nested quoted line.

GitHub extends quotes into five alert types. They cannot be nested inside
another element, and the guidance is one or two per document rather than a run.
Separate them with an empty quote line rather than a blank line, which would end
the blockquote:

> [!NOTE]
> Background the reader needs even when skimming.
>
> [!TIP]
> Advice that makes the task easier.
>
> [!IMPORTANT]
> Key information needed to reach the goal.
>
> [!WARNING]
> Urgent information that avoids a problem.
>
> [!CAUTION]
> Risk or a negative outcome of an action.

## 9. Code

A fenced block takes a language. GitHub highlights it, and it stops a formatter
from rewrapping the contents as prose.

```ts
export const cn = (...xs: string[]) => xs.filter(Boolean).join(' ');
```

A fence containing a fence uses a longer delimiter:

````markdown
```ts
const nested = true;
```
````

Indentation by four spaces also marks a code block, with no language. It is
valid GFM but mixing it with fences trips markdownlint MD046, so use the fence
form unless highlighting truly adds nothing.

Tabs are not permitted except in languages where a tab _is_ the indentation:
`go`, `make`, `makefile`, `gmake`, `cmake`. markdownlint MD010 flags hard tabs elsewhere.

## 10. Tables

At least three hyphens per column, and a blank line before the table or it will
not render:

| Layer        | Purpose               | When             |
| ------------ | --------------------- | ---------------- |
| `rules/`     | always-on constraints | every task       |
| `skills/`    | on-demand procedure   | matching trigger |
| `playbooks/` | guided walkthrough    | complex task     |

Colons align the column — left, centre, right:

| Left | Centre | Right |
| :--- | :----: | ----: |
| a    |   b    |     1 |
| c    |   d    |     2 |

Pipes at either end are optional, cells need not be the same width, and
formatting works inside cells. Alignment is a house convention, not a Markdown
requirement — MD060 is disabled in `.markdownlint.json`, so padding is not checked.

| Escaped pipe | Backtick |
| ------------ | -------- |
| a \| b       | `` ` ``  |

## 11. Rules and separators

Three or more asterisks, dashes or underscores on a line of their own:

---

## 12. Footnotes

Reference in the text[^why], defined anywhere in the file[^how]. Not supported
in GitHub wikis.

[^why]: Footnotes collect a detail that would interrupt the prose.

[^how]: A definition may span lines; end each with two spaces for a break.

## 13. Raw HTML and comments

Inline HTML passes through, which is how a key chord such as the one below is
written. markdownlint flags inline HTML by default, so the elements here are
shown as source rather than live; MD033 is disabled in `.markdownlint.json`
so they are allowed.

```html
<kbd>Ctrl</kbd> + <kbd>P</kbd>

<details>
  <summary>Collapsible section</summary>

  The body is ordinary Markdown.
</details>
```

An HTML comment is invisible in the rendered output, and hidden from link
checking:

<!-- Anything here is hidden from readers and from link checking. -->

The older `[//]: # (...)` comment form works in static-site generators but not
on GitHub, so it is not the portable choice.

## 14. Emoji

`:smile:` renders as a shortcode on GitHub. Emoji in technical prose should be
rare — a decorative glyph does not survive translation or a screen reader as
well as the sentence does.

## Checklist

- [ ] One H1; headings nest without skipping.
- [ ] Frontmatter carries `name` and `description` in skills and standards.
- [ ] Every fence names a language; nested fences use a longer delimiter.
- [ ] Blank line before every table.
- [ ] Lists use one marker; nested items indent two spaces.
- [ ] One emphasis style throughout the file.
- [ ] Links name their target; images carry alt text.
- [ ] Internal links are relative; paths appear in backticks.
- [ ] No hard tabs, no trailing whitespace, exactly one final newline.
- [ ] `npm run markdown` and `npm run validate` pass.
