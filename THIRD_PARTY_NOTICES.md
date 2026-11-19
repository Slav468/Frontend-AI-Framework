# Third Party Notices

This project incorporates skills and materials adapted from the third-party
sources below. Licenses were verified against the upstream repositories
(2026-11-19); each is MIT, which permits use and modification with the
license and copyright notice preserved. When this repository is distributed,
ship the upstream license texts together with this file.

## Sources

### 1. obra/superpowers

- **License**: MIT — <https://github.com/obra/superpowers>
- **Notes**: Original source of the superpowers methodology; conventions
  adapted to FAIF format

### 2. coreyhaines31/marketingskills

- **License**: MIT — <https://github.com/coreyhaines31/marketingskills>
- **Notes**: Marketing skills collection; reorganized for the FAIF skills
  taxonomy (`marketing/*`, `social/*`)

### 3. browser-use/browser-use

- **License**: MIT — <https://github.com/browser-use/browser-use>
- **Notes**: Browser automation utilities; API paths adapted, tier
  assignments updated (`automation/*`)

### 4. dietrichgebert/ponytail

- **License**: MIT — <https://github.com/dietrichgebert/ponytail>
- **Notes**: Ponytail CSS-in-JS methodology; conventions mapped to FAIF
  tiers (`automation/ponytail`)

### 5. shadcn-ui/ui

- **License**: MIT — <https://github.com/shadcn-ui/ui>
- **Notes**: UI component library; component names and workflows adapted
  (`ui/*`)

## Formerly derived, rewritten in-repo

Skills originally adapted from `anthropics/skills` (no license granted by
the upstream repository) were **fully rewritten in-repo** as original
content and are no longer derived from it:

- `skills/prompting/prompt-engineering.md` (was `anthropic-prompt-engineering`)
- `skills/prompting/llm-streaming.md` (was `anthropic-streaming`)
- `skills/prompting/*`, `skills/documents/*` (docx, xlsx, pdf, pptx, doc-coauthoring),
  `skills/context/find-skills.md`, `skills/api/mcp-builder.md`,
  `skills/ui/*` (theme-factory, web-artifacts-builder, brand-guidelines),
  `skills/testing/webapp-testing.md`

## Convention Compliance

All modified skills follow the canonical convention from:

- `templates/skill.md`
- `skills/CONTRACT.md`

**Frontmatter fields required:**

- `name`, `description`, `tier`, `tags`
- `allowed-tools`, `composes`, `requires`, `globs`
- `alwaysApply`, `anti-patterns`, `examples`

**Body sections:**

- `## Purpose`
- `## When To Use`
- `## Method` (or `## Procedure`/`## Strategy` where appropriate)
- `## Checkpoints`
- `## Done-when`
- `## See also`

## Verification Status

| Source                        | License | Status              |
| ----------------------------- | ------- | ------------------- |
| obra/superpowers              | MIT     | Verified 2026-11-19 |
| coreyhaines31/marketingskills | MIT     | Verified 2026-11-19 |
| browser-use/browser-use       | MIT     | Verified 2026-11-19 |
| dietrichgebert/ponytail       | MIT     | Verified 2026-11-19 |
| shadcn-ui/ui                  | MIT     | Verified 2026-11-19 |
| anthropics/skills             | none    | Removed — content rewritten in-repo |
