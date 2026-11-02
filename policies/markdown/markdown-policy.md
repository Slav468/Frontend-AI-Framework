---
name: Markdown Policy
description: Non-negotiable structural rules for writing and editing any Markdown file in the repo (docs, rules, skills, ADRs, changelogs, READMEs).
tier: extended
tags:
    - markdown
    - style
---

# Markdown Policy

Non-negotiable rules for writing and editing Markdown. Applies to every `.md`
file: docs, rules, skills, ADRs, changelogs, comments, READMEs.

Rule identifiers are [markdownlint][rules] rules. `scripts/mdcheck.js` enforces
the structural subset without adding a dependency; this repository declares none.

## Structure

1. **One `#` H1 per document** at the top; use it for the title only [MD025].
2. Nest headings by level; never skip, and never exceed H6 [MD001].
3. Keep headings sparse and descriptive; no heading with empty content.
4. Exactly one blank line above and below every heading [MD022]; never more than
   one consecutive blank line [MD012].

## Blocks

1. One blank line before and after every fence, list and table
   [MD031, MD032, MD058].
2. Every fence names a language for code and data [MD040]. A fence containing a
   fence uses a longer delimiter — three backticks cannot close four.
3. Fenced blocks only, never indented [MD046], and one fence character per
   document [MD048].
4. Tables need a header row, a `| --- |` separator and at least three hyphens
   per column [MD055, MD056]. Every row keeps the header's column count.
5. Horizontal rules are one style per document [MD035].
6. A blank line starts a new paragraph. A hard line break inside one needs two
   trailing spaces or a trailing backslash.

## Content

1. Markdown text is written for humans **and** for agents — clarity first.
2. One emphasis style and one strong style per document [MD049, MD050]. The
   reference uses `_italic_` and `**bold**`; bold italic is `**_both_**`.
3. Lists are consistent: `-` for bullets and `1.` for ordered steps, one marker
   per document [MD004, MD029]. Nested items indent **two** spaces [MD007].
4. Task items are `- [ ]` and `- [x]` [MD030]. A bullet beginning with a link is
   not a task item.
5. Do not use emphasis where a heading belongs [MD036].
6. **Headers** (`##`/`###`) and `<hN>` are not for styling-only separation.

## Inline

1. Escape a character that would otherwise be markup with a backslash.
2. Images need alt text [MD045]; an empty alt is only for decoration.
3. No hard tabs, except in `go` and `make` blocks where a tab is the indentation.
4. No trailing whitespace, and exactly one newline at end of file [MD047].

## Links & references

1. Prefer relative links for framework-internal references, and make sure the
   target exists [MD057].
2. Paths, commands and file names go in backticks (`` `src/utils/api.ts` ``).
3. Link text names its target — never "here" or "this link" [MD059]. An anchor
   must match the heading slug exactly [MD051].
4. A bare URL goes in angle brackets [MD034].
5. Do not paste large inline JSON/YAML in prose; reference or embed it in a
   fence.

## Editing / diff hygiene

1. Preserve the surrounding markdown; edit the smallest slice.
2. Never break a heading's underline (`=` for h1, `-` for h2) if it uses Setext
   style [MD003].
3. Do not leave stray whitespace-only lines or trailing spaces.
4. After editing, re-read the block to ensure fences, lists and tables are
   balanced.

## Meta

1. In the framework, a `.md` fact file must keep a "Referenced by"/"Fill-in"
   header consistent with `context/*` and `commands/*` conventions.
2. If a heading references code, show representative code in a fenced block —
   don't describe code in prose alone.

## Where we deliberately differ from the defaults

These are house rules, not Markdown requirements, and the config in
`.markdownlint.json` records them so an external run agrees with ours.

- **Aligned table columns.** Markdown does not require padding and `mdcheck`
  checks column count, not alignment. We align because the raw source is
  reviewed in diffs.
- **Inline HTML is allowed.** `<kbd>`, `<details>` and friends are useful, and
  `mdcheck` verifies that paired tags balance. markdownlint forbids all inline
  HTML by default.
- **Comments** are HTML comments `<!-- … -->`, hidden from readers and from
  link checking. The older `[//]: # (…)` form works in some static-site
  generators but not on GitHub, so it is not the portable choice here.

## Scope of these rules

1. **New documents follow these rules in full**, without exception.
2. **Existing documents are rewritten in full when they are worked on**, not
   patched in place. Touching a file at all commits you to bringing the whole
   file up to these rules in the same change: every table aligned, every fence
   carrying a language, every heading nesting correctly. Correcting one line
   leaves the file half-converted, which is worse than leaving it alone —
   the next reader cannot tell which parts are current and which are legacy,
   and no gate can tell either.

    Reformatting a file nobody asked about produces a diff nobody can review,
    which is the opposite of the diff-hygiene rules above. The two rules are not
    in tension: the work is scoped to files you are already changing, and within
    a file it is complete.

3. A sweep over many files is justified only when the change is mechanical and
   reviewable in one pass. Re-aligning 185 tables was reverted for exactly this
   reason: it closed nothing, it lengthened 217 lines, and it broke a test that
   asserts on text the rewrite had moved.

4. **A document's own convention survives.** Full rewrite does not mean
   imposing a style the file does not use. A document whose tables all carry a
   compact `| --- |` separator keeps it; `mdcheck` reads that as the file's
   convention and does not demand alignment it never had. That exemption covers
   table width and nothing else: line length and list numbering are not a house
   style, and no document is exempt from them. The read-only audits are the
   worked example. Their twelve compact tables stay compact, their prose is
   wrapped, and their backlog keeps its identifiers by dropping list semantics
   rather than renumbering — `4. …` became `- **4.** …` — because a number in a
   plan is an ID, not a counter, and renumbering each block from 1 would have
   deleted every ID a reader cites.
5. **A GitHub issue/PR template is a body fragment, not a document.** GitHub
   pastes it under a title it renders itself, so `## …` is the correct opening
   and the one-H1 rule does not apply. `scripts/mdcheck.js` exempts `.github/`
   from that rule alone — every other rule still applies, and the directory
   stays in the scanned file set.

## Framework files (skills, rules, standards, templates)

1. **Start from a template, not a blank file.** Copy `templates/skill.md` for a
   new skill, `templates/rule.md` for a new rule. The template carries the
   required frontmatter and canonical sections — do not delete the frontmatter
   skeleton.
2. **Frontmatter is mandatory** for skills and standards: `name` (title case)
   plus `description` (1–2 lines). Files without both fail `fmcheck` — a `#` H1
   is not a substitute.
3. **Wire every new skill into a trigger.** Add `skills/<dir>/<name>` to the
   matching `triggers/<domain>.yaml` `include.skills`. A skill not wired to any
   trigger is an orphan and `npm run coverage` fails.
4. **Validate before finishing a framework task.** Run `npm run validate`, and
   `npm run manifest` after count-affecting changes, fixing every failure
   before reporting the task done. The pre-commit hook re-runs this.
5. **One H1 per file, and it is the title only.** For a skill it matches the
   frontmatter `name`; for a rule, the rule title.

## Syntax reference

1. `docs/markdown-basics.md` covers every element with source syntax.
2. `docs/markdown-style.md` covers project conventions and examples.
3. `docs/markdown-reference.md` renders every element live, beside the rule that
   governs it — use it as the template for a new document.
4. `rules/general/markdown.md` is the short always-on list.
5. `skills/markdown/format-markdown.md` is the procedure for repairing a
   document without changing its meaning.

[rules]: https://github.com/DavidAnson/markdownlint/blob/v0.41.1/doc/Rules.md
