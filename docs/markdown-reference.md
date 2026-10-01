# Markdown Reference

Every element Markdown has, rendered live, with the rule that governs it. Use it
as a template and as a smoke test: if this file validates, your document is
structurally sound.

## Sources

| Source | What it fixes |
| ------ | ------------- |
| [GitHub Flavored Markdown syntax](https://docs.github.com/ru/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax) | what renders, and what does not |
| [Tables](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/organizing-information-with-tables) | pipe-table specifics |
| [Дока style guide](https://github.com/doka-guide/content/blob/main/docs/styleguide.md) | editorial rules for Russian technical prose |
| `policies/markdown/markdown-policy.md` | this repository's binding rules |

Precedence when they disagree: the policy wins, then this project, then GFM.

## 1. Document skeleton

A document starts with frontmatter when it is a skill, standard, rule or
template — `name` and `description` are mandatory there and `fmcheck` rejects the
file without them. Plain documentation may omit it:

````yaml
---
name: Example
description: One or two lines saying what this file is for.
tier: extended
tags:
  - example
---
````

Then one H1, and headings that never skip a level. GFM renders H1 through H6;
six is the maximum.

## 2. Text

A blank line starts a new paragraph. Two trailing spaces, or a trailing
backslash, forces a line break inside one.

```text
Первая строка абзаца  
вторая строка — перенос по двум пробелам в конце.
Третья строка — перенос по обратному слэшу\
и она новая.
```

Long paragraphs are harder to read in source and to review in a diff. Wrap
prose at the width the surrounding documents use.

## 3. Emphasis

**bold**, _italic_, ***both***, ~~struck through~~, and `inline code` for
identifiers, paths and commands.

***Bold and italic*** combines with three asterisks, so the skill rule "do not
nest emphasis" is a style preference rather than a formatting limit. Nesting a
code span inside emphasis is fine; nesting emphasis inside emphasis is not
portable.

## 4. Escaping

Backslash escapes a character that would otherwise be markup: \*not emphasis\*,
\# not a heading, \[not a link\], and a literal pipe inside a table cell is
written `\|`.
## 5. Links

Inline links, relative paths, anchors, autolinks and reference style:

- [A relative link](../policies/markdown/markdown-policy.md) — the form this
  repository requires for internal references.
- [An anchor link](#5-links) to a heading in this file.
- <https://example.com/absolute> becomes a link without extra syntax.
- <someone@example.com> becomes a mailto link.
- [A reference link][ref] keeps the prose readable when the URL is long.

[ref]: https://docs.github.com/en/get-started/writing-on-github

Never write "here" or "this link" as the text — name the target, per the Дока
style guide.

## 6. Images

![A short description of the image](img/example.png)

The alt text is mandatory; it is read aloud by screen readers and displayed
when the image fails to load. Use an empty alt for decorative images.

## 7. Lists

Bullets, ordered steps, nesting and task lists are all one list family.

- A bullet.
- Another bullet.
    - A nested bullet, indented four spaces.
    - Second nested bullet.

1. First step.
2. Second step.
    1. Nested ordered item.
    2. Second nested item.

## 8. Blockquotes and alerts

A plain quote, then nested one level:

> A quoted line.
>
> > A nested quoted line.

GitHub extends quotes into five alert types. They cannot be nested inside
another element, and the guidance is to use one or two per document rather than
a run of them.

> [!NOTE]
> Background the reader needs even when skimming.

> [!TIP]
> Advice that makes the task easier.

> [!IMPORTANT]
> Key information needed to reach the goal.

> [!WARNING]
> Urgent information that avoids a problem.

> [!CAUTION]
> Risk or a negative outcome of an action.

## 9. Code

Fenced blocks take a language. GitHub highlights it, and it also stops a
formatter from rewrapping the contents as prose.

```ts
export const cn = (...xs: string[]) => xs.filter(Boolean).join(' ');
```

A fence containing a fence uses a longer delimiter:

````markdown
```ts
const nested = true;
```
````

## 10. Tables

Three hyphens minimum per column, and a blank line before the table or it will
not render:

| Layer | Purpose | When |
| ----- | ------- | ---- |
| `rules/` | always-on constraints | every task |
| `skills/` | on-demand procedure | matching trigger |
| `playbooks/` | guided walkthrough | complex task |

Colons align the column — left, centre, right:

| Left | Centre | Right |
| :--- | :----: | ----: |
| a | b | 1 |
| c | d | 2 |

Pipes at either end are optional, cells need not be the same width, and
formatting works inside cells. Alignment is a house convention, not a Markdown
requirement — `mdcheck` checks column *count*, not padding.

| Escaped pipe | Backtick |
| ------------ | -------- |
| a \| b | `` ` `` |

## 11. Rules and separators

Three or more asterisks, dashes or underscores on their own line:

***

## 12. Footnotes

Reference in the text[^why], defined anywhere in the file[^how].

## 13. Raw HTML and comments

Inline HTML passes through, which is how `<kbd>Ctrl</kbd> + <kbd>P</kbd>`
renders as a key chord. `<details>` folds content away.

<details>
<summary>Collapsible section</summary>

The body is ordinary Markdown.

</details>

An HTML comment is invisible in the rendered output:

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
- [ ] Lists use one marker; nested items indent four spaces.
- [ ] Links name their target; images carry alt text.
- [ ] Internal links are relative; paths appear in backticks.
- [ ] No hard tabs, no trailing whitespace, exactly one final newline.
- [ ] `node scripts/mdcheck.js` and `npm run validate` pass.
[^why]: Footnotes collect a detail that would interrupt the prose.
[^how]: A definition may span lines; end each with two spaces for a break.

Not supported in GitHub wikis.
Indentation by four spaces also marks a code block, without a language — use
it only where highlighting adds nothing, since the fence form is unambiguous.

    plain indented block, no language

Tabs are not permitted except in languages where a tab *is* the indentation:
`go`, `make`, `makefile`, `gmake`, `cmake`. `mdcheck` enforces this.
- [ ] An open task.
- [x] A finished task.

The marker style is a house rule — pick `-` or `*` and stay with it — while the
four-space indent is a Markdown requirement: three spaces nests inside a `1.`
item, four is unambiguous everywhere.

HTML entities work too — `&macr;` renders as &macr; — but the backslash is
preferred because it stays readable in plain text.