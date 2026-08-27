# Markdown Style Guide

How to write, edit and verify Markdown so documents stay correct, readable and
`diff`-friendly. Applies to all `.md` in this framework and in projects it drives.

## 1. Headings

- Exactly **one `#` H1** per file — the document title.
- Use `##`/`###` for sections; **don't skip levels** (`##` → `####` is wrong).
- Setext style (`===`/`---` underlines) is allowed but pick ONE style per file
  and keep the underline full-width under the heading text.
- Keep headings meaningful; no empty heading bodies.

```markdown
# This is the only H1

## Section

Content.

### Sub-section

Content.
```

## 2. Code & data in fenced blocks

Always give the language. Never leave the fence un-labelled for code/YAML/JSON.

```ts
export function cn(...inputs: string[]) {
  return inputs.filter(Boolean).join(' ');
}
```

```yaml
name: react
match: { paths: ['**/*.tsx'] }
```

> Note the fence language matters: GitHub/editors colour it, and it stops linters
> autoformatting prose as code.

## 3. Lists

- Bullets: `-` (or `*`) — pick one and stay consistent in a file.
- Ordered steps: `1.` (renumber auto-handled by most editors).
- Don't mix `-` and `1.` markers within the same list.
- Keep list item bullets aligned; indent child items with spaces.

```markdown
Steps:

1. Inspect.
2. Plan.
3. Execute.

Notes:

- use `const`;
- avoid `any`.
```

## 4. Emphasis & inline

- **Bold** for key terms; `code` for paths/commands/identifiers.
- _Italic_ sparingly. Don't nest emphasis in emphasis.
- Use `---` (horizontal rule) sparingly to separate large blocks.

## 5. Links & references

- Prefer **relative links** for framework-internal refs (`../context/stack.md`).
- Use backticks for file paths and commands, not for prose words.
- Anchor links only when the target file/folder is stable.

```markdown
See [Stack Context](../context/stack.md) and run `npm run build`.
```

## 6. Tables

- Start with a header row, then a `| --- |` separator row.
- Keep column widths aligned; Pad with spaces so pipes line up.
- After editing a row, rebuild alignment.
- Don't put multi-line content in a cell; use fences or a separate section.

```markdown
| Layer   | Purpose   | Count |
| ------- | --------- | ----- |
| rules/  | always-on | 46    |
| skills/ | on demand | 120   |
```

## 7. Editing & diff hygiene

- Edit the **smallest slice**; don't rewrite whole file when a paragraph changes.
- Never reflow a surrounding code block or list just because it's on the page.
- Balance fences: every ``` must close. Re-read after editing.
- Remove trailing whitespace and stray blank lines at EOF.
- If a heading references code (e.g. "Triggers"), **show** the code in a fence,
  don't describe it in prose only.

## 8. Verification checklist (before saving)

- [ ] Exactly one `#` H1; headings nest, no skipped levels.
- [ ] All fences closed, each with a language for code/data.
- [ ] Lists use one marker style; indentation aligned.
- [ ] Tables aligned; separator row present.
- [ ] Relative links for internal refs; paths/commands in backticks.
- [ ] Smallest-scope diff; unchanged content intact; no trailing whitespace.

## 9. Agents: markdown as an output

When an agent produces a `.md` file, treat `#` hierarchy and fences as the
contract — a parsed doc should never break an H1/nesting/fence. If in doubt,
apply `/write-markdown` before finalizing.
