# /write-markdown

Write or edit a Markdown file correctly: structure, fences, lists, tables, links,
and balanced, scoped diffs.

## Behavior

1. Load **markdown trigger**: `triggers/markdown.yaml` (policy
   `markdown/markdown-policy`, rules `general/markdown`).
2. Pull the guide: `docs/markdown-style.md`.
3. Before writing:
   - one `#` H1 only; nest headings, no skipping;
   - explicit-language fenced blocks for code/data; relative internal links;
   - backticks for paths/commands.
4. When editing:
   - smallest scoped slice; preserve surrounding markdown;
   - rebuild table alignment; keep fences/lists balanced;
   - no stray whitespace/trailing spaces.
5. Validate: re-read the edited block; run a final scan for broken fences, mixed
   lists, skipped heading levels, unbalanced tables.
6. Report files changed + the checks applied.

## Activated by

- `/write-markdown`
- Trigger: `markdown.yaml` (any `.md` file path)

## Resources

- Policy: `policies/markdown/markdown-policy.md`
- Guide: `docs/markdown-style.md`
- Rules: `rules/general/markdown.md`

## Done-when

- Markdown is structurally valid, consistent, scoped, and verified (fences,
  lists, headings, tables balanced).
