# /write-docs

Write or update project documentation (README, ADR, API docs, CHANGELOG) based on
**confirmed context**, never on invention.

## Behavior

1. Ensure `context/` is sourced first:
    - existing repo → run `/sync-context` (extract facts from code);
    - if key facts are missing → ask via `/clarify-task` (marked `needs human`).
2. Determine the doc type and where it lives:
    - README → root, from `context/project-context.md` + `context/stack.md` + `context/folder-structure.md`;
    - ADR / architecture note → from `context/architecture.md` + `policies/architecture/*`;
    - API docs → from `context/api.md` (service/type/error conventions);
    - CHANGELOG → from actual changes (git history/diff), not a guess.
3. Apply authoring rules:
    - `policies/markdown/markdown-policy.md` and guide `docs/markdown-style.md`
      (one `#` H1, nested headings, fenced blocks with language, tables, links);
    - `rules/general/documentation.md` (document public APIs + non-obvious
      decisions; keep close to code; update when contracts change; don't over-doc).
4. Draft the doc with sections; mark any item that needs human confirmation as
   `> needs human:` rather than inventing it.
5. Validate (markdown structure via `/write-markdown` checks) and report changed
   files + the facts each section was sourced from.

## Activated by

- `/write-docs`
- Trigger: `context.yaml` (keywords "documentation", "README", "ADR")

## Resources

- Context: `context/*.md` (sourced)
- Policy: `policies/markdown/markdown-policy.md`, `rules/general/documentation.md`
- Guide: `docs/markdown-style.md`
- Workflows: `analysis/sync-context.md` (prerequisite), `writing/write-docs.md`

## Done-when

- Doc written from confirmed facts, markdown valid, human-need items flagged.
