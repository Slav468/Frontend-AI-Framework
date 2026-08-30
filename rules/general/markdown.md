# Markdown (always-on)

Short, always-applicable markdown rules. Full detail: `docs/markdown-style.md`.
Full syntax reference (headings, emphasis, lists, links, images, code, quotes,
tables, checklists, anchors, HTML, entities, comments, emoji): `docs/markdown-basics.md`.

- One `#` H1 per doc; nest headings without skipping levels.
- Use fenced blocks with an explicit language for any code/data.
- Keep lists consistent (one bullet/ordered marker style per list).
- Prefer relative links for internal refs; wrap paths/commands in backticks.
- Edit the smallest slice; keep fences, lists and tables balanced.
- No trailing whitespace; no stray blank lines at EOF.
- Re-read the edited block before considered done.
- **Line break inside a paragraph**: end the line with two spaces (`  `) — a
  single newline is not a `<br/>`.
- **Nested list items**: indent with 4 spaces (`1. item` → `    - sub-item`).
- **Checklists**: `- [ ] task` for open, `- [x] task` for done.
- **Images**: `![alt text](src)`; always provide alt text (empty for decorative).
- **Comments**: `[//]: # (comment text)` — not rendered in the final output.
- **Emoji (GitHub)**: `:emoji_name:` (e.g. `:smile:`).
