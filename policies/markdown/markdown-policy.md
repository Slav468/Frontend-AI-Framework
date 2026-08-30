# Markdown Policy

Non-negotiable rules for writing and editing Markdown. Applies to every `.md`
file: docs, rules, skills, ADRs, changelogs, comments, READMEs.

## Structure

1. **One `#` H1 per document** at the top; use it for the title only.
2. Nest headings by level; never skip (no `##` → `####`).
3. Keep headings sparse and descriptive; no heading with empty content.

## Content

4. Markdown text is written for humans **and** for agents — clarity first.
5. Use **fenced code blocks** with an explicit language for code, YAML, JSON,
   statuses: ` ```ts `, ` ```yaml `, etc. Never use the fence without a language
   when the content is code/data.
6. Lists are consistent: use `- ` for bullets and `1.` for ordered steps; do not
   mix markers mid-list.
7. **Headers** (`##`/`###`) and `<hN>` are not for styling-only separation.

## Links & references

8. Prefer relative links (`../context/stack.md`) over absolute or pasted URLs for
   framework-internal references.
9. Paths, commands and file names go in backticks (`` `src/utils/api.ts` ``).
10. Do not paste large inline JSON/YAML in prose; reference or embed in a fence.

## Editing / diff hygiene

11. Preserve the surrounding markdown; edit the smallest slice.
12. Never break a heading's underline (`=` for h1, `-` for h2) if it uses Setext style.
13. Keep table column alignment consistent; rebuild alignment when a row changes.
14. Do not leave stray whitespace-only lines or trailing spaces.
15. After editing, re-read the block to ensure fences and lists are balanced.

## Meta

16. In the framework, a `.md` fact file must keep a "Referenced by"/"Fill-in"
    header consistent with `context/*` and `commands/*` conventions.
17. If a heading references code (e.g. "Triggers"), show representative code inside
    a fenced block — don't describe code in prose alone.

## Framework files (skills, rules, standards, templates)

18. **Start from a template, not a blank file.** Copy `templates/skill.md`
    for a new skill, `templates/rule.md` for a new rule. The template carries
    the required frontmatter and canonical sections — do not delete the
    frontmatter skeleton.
19. **Frontmatter is mandatory** for skills/standards: `name` (title case) +
    `description` (1–2 lines). Files without both fail `fmcheck` — a `#` H1
    is not a substitute for frontmatter.
20. **Wire every new skill into a trigger.** Add `skills/<dir>/<name>` to the
    matching `triggers/<domain>.yaml` `include.skills`. A skill not wired to
    any trigger is an orphan — `npm run coverage` (reachability gate) fails.
21. **Validate before finishing a framework task.** After creating/editing a
    `.md` framework file, run `npm run validate` (and `npm run manifest`
    after count-affecting changes) and fix every failure **before** reporting
    the task done. The pre-commit hook re-runs this as a final gate.
22. **One H1 per file; H1 is the title only.** For skills, this matches the
    frontmatter `name`; for rules, the rule title. Do not nest another `#`
    below an existing `#`.

## Syntax reference

23. **Consult `docs/markdown-basics.md` for full syntax** — headings, paragraphs
    and line breaks (2 trailing spaces), emphasis, lists (nested = 4 spaces),
    links, images (alt text mandatory), code blocks with language, quotes,
    horizontal rules, tables (+HTML), checklists, anchor links, auto-links,
    inline HTML, HTML-entities, comments `[//]: # (...)`, GitHub emoji.
24. **Use the syntax from `docs/markdown-basics.md` for any element not covered
    by the structure rules above** (e.g. checklist renders as interactive
    checkboxes on GitHub, comments stay hidden in rendered output).
