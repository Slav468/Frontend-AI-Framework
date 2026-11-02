# /write-markdown

Write or edit a Markdown file correctly: structure, fences, lists, tables, links,
and balanced, scoped diffs.

## Behavior

1. Load **markdown trigger**: `triggers/markdown.yaml` (policy
   `markdown/markdown-policy`, rules `general/markdown`).
2. Pull the guides: `docs/markdown-style.md` (conventions/verification) and
   `docs/markdown-basics.md` (full syntax: line breaks, nested lists,
   checklists, images, anchors, HTML, comments, emoji).
3. Before writing:
    - one `#` H1 only; nest headings, no skipping;
    - explicit-language fenced blocks for code/data; relative internal links;
    - backticks for paths/commands.
    - For framework files (skills/rules/standards): copy the matching template
      (`templates/skill.md` / `templates/rule.md`) — keep the frontmatter.
4. When editing:
    - smallest scoped slice; preserve surrounding markdown;
    - rebuild table alignment; keep fences/lists balanced;
    - no stray whitespace/trailing spaces.
5. **Validate (mandatory):** run `npm run validate`; fix **every** failure
   (broken fences, mixed lists, skipped headings, unbalanced tables, bad
   frontmatter, orphan skills, broken links) before continuing. After
   count-affecting changes run `npm run manifest` so `MANIFEST.json` and
   `README.md` stay in sync.
6. Report files changed + the checks applied + validation result.

## Activated by

- `/write-markdown`
- Trigger: `markdown.yaml` (any `.md` file path)

## Resources

- Policy: `policies/markdown/markdown-policy.md`
- Syntax reference: `docs/markdown-basics.md`
- Guide: `docs/markdown-style.md`
- Rules: `rules/general/markdown.md`

## Done-when

- Markdown is structurally valid, consistent, scoped, and verified (fences,
  lists, headings, tables balanced).
