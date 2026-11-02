---
name: Markdown Document Structure
description: >-
    Organize a Markdown document so it stays navigable as it grows: one H1 title,
    a clean H2/H3 heading hierarchy without skipped levels, YAML frontmatter for
    standalone pages, a table of contents for long documents, and internal links
    whose anchors match heading slugs exactly. Pairs with
    skills/markdown/format-markdown (formatting) — this skill handles structure,
    not surface syntax.
tags:
    - markdown
    - structure
tier: extended
---

# Markdown Document Structure

## Purpose

Keep Markdown documents readable, navigable and linkable as they grow. A
well-structured document has exactly one `#` H1 title, headings that nest
without skipping levels, optional YAML frontmatter for standalone pages, a table
of contents for long documents, and internal links whose anchor text resolves to
a real heading slug. This skill handles **document structure**; surface
formatting (fences, spacing, lists, tables) belongs to
`skills/markdown/format-markdown`.

## When To Use

- Creating a new standalone Markdown page or docs article.
- Adding sections to an existing document and needing a heading plan.
- Linking between framework documents (relative paths, anchor slugs).
- A document has grown long and needs a table of contents.
- An internal link or anchor breaks because a heading was renamed or removed.

## When NOT To Use

- Pure formatting fixes (fences, blank lines, list markers, table alignment) —
  use `skills/markdown/format-markdown` instead.
- Repairing broken syntax inside code fences — formatting skill owns that.

## Method

1. **Set the title.** Exactly one `#` H1 at the top of the document; it is the
   title and matches the frontmatter `name` when frontmatter exists. No other
   H1 in the file.
2. **Plan the heading hierarchy.** Use `##` for sections and `###` for
   sub-sections; never skip a level (`##` → `####`). Keep heading bodies
   non-empty and descriptive.
3. **Add frontmatter for standalone pages.** YAML block between `---` delimiters
   at the very top: `name` (title case), `description` (1–2 lines), optional
   `tags`. Never break the `---` delimiters or YAML validity.
4. **Add a table of contents for long documents.** List the `##` and `###`
   headings as relative anchor links (`[Section](#section-slug)`); anchor slugs
   must match the heading text exactly (case, spaces→hyphens).
5. **Use relative internal links.** Link text names its target — never "here" or
   "this link". Paths like `../context/stack.md` must resolve to an existing
   file.

### Example frontmatter + TOC

```markdown
---
name: Stack Context
description: >-
    Records the confirmed framework stack and its sources. Updated only when the
    stack changes.
tags:
    - context
    - stack
---

# Stack Context

## Table of Contents

- [Framework](#framework)
- [Styling](#styling)
- [Tests](#tests)

## Framework

React 19, TypeScript, Vitest. No Next.js, Tailwind or Radix UI.

## Styling

SCSS + CSS Modules. BEM naming.

## Tests

Vitest 4.x. `npm test` runs the suite.
```

## Checkpoints

- Exactly one `#` H1; it is the document title only.
- Headings nest without skipped levels; no empty heading bodies.
- Frontmatter (if present) is valid YAML with `name` and `description`.
- Every internal link target exists; link text names its target.
- Every anchor (`#slug`) matches its heading slug exactly.
- Long documents have a table of contents listing `##`/`###` sections.

## Done-when

- Document structure verified: one H1, clean hierarchy, no broken links or
  anchors.
- Frontmatter valid (if the document is a standalone page).
- Table of contents present for documents longer than one screen.
- `node scripts/mdcheck.js` passes on the edited file; `npm run validate`
  reports no trigger/skill drift.

## See also

- `skills/markdown/format-markdown` — surface formatting (fences, spacing,
  lists, tables); the sibling skill this one pairs with.
- `rules/general/markdown.md` — always-on Markdown rules.
- `policies/markdown/markdown-policy.md` — non-negotiable structural rules.
