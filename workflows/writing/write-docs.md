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
4. **Write** — follow `docs/markdown-style.md` and `policies/markdown/*`
   (one `#` H1, nested headings, language-tagged fences, aligned tables, relative
   links, paths in backticks). Follow `rules/general/documentation.md` (public
   APIs + non-obvious decisions; keep close to code; no over-documentation).
5. **Flag unknowns** — anything not confirmed → `> needs human:` inline; never
   fabricate.
6. **Validate** — markdown-style checks; re-read the edited block.
7. **Report** — changed files + which context facts each section used.

## Guards

- Never write a fact not confirmed from code/context or user statement.
- Never dump secrets; reference config keys only.
- Keep docs close to code and update when contracts change.

## Completion criteria

- Doc accurate to confirmed context, markdown valid, unknowns flagged.
