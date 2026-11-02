---
name: Write Project Documentation
type: workflow
category: writing
---

# Write Project Documentation

## Purpose

Produce accurate, well-structured project docs from confirmed `context/`, applying
markdown authoring rules — without inventing facts.

## When to use

README, ADR, API docs, or CHANGELOG needs to be created or updated.

## Workflow

1. **Source first** — run `/sync-context` (extract facts from code) or confirm
   `context/` is populated; for greenfield, run `/init-context`.
2. **Clarify gaps** — if essential facts are missing (purpose, non-goals), ask via
   `/clarify-task`; record answers or mark `needs human`.
3. **Scope** — choose doc type and target file from context:
    - README → `project-context.md`, `stack.md`, `folder-structure.md`;
    - ADR → `architecture.md`, `policies/architecture/*`;
    - API docs → `api.md`;
    - CHANGELOG → git history/diff (confirmed).
4. **Write** — follow `docs/markdown-style.md` (conventions) and
   `docs/markdown-basics.md` (full syntax: line breaks, nested lists,
   checklists, images, anchors, HTML, comments, emoji), and
   `policies/markdown/*`
   (one `#` H1, nested headings, language-tagged fences, aligned tables, relative
   links, paths in backticks). Follow `rules/general/documentation.md` (public
   APIs + non-obvious decisions; keep close to code; no over-documentation).
   For framework files (skills/rules/standards), start from the matching
   template (`templates/skill.md` / `templates/rule.md`) and keep the
   frontmatter.
5. **Flag unknowns** — anything not confirmed → `> needs human:` inline; never
   fabricate.
6. **Validate (mandatory)** — run `npm run validate`; fix every failure
   (broken fences, mixed lists, skipped headings, unbalanced tables, bad
   frontmatter, orphan skills, broken links). After count-affecting changes run
   `npm run manifest` to sync `MANIFEST.json`/`README.md`. Only then re-read the
   edited block and report.
7. **Report** — changed files + which context facts each section used +
   validation result.

## Guards

- Never write a fact not confirmed from code/context or user statement.
- Never dump secrets; reference config keys only.
- Keep docs close to code and update when contracts change.

## Completion criteria

- Doc accurate to confirmed context, markdown valid, unknowns flagged.
