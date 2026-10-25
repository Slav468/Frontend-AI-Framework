# Enrichment Plan: Skills Library Expansion from External Repositories

## Objective

Enrich the FAIF skills library by importing relevant skills from 6 external repositories, enforce canonical convention across all skills, and remove broken/duplicate skills.

---

## Source Repositories Analyzed

| Repository                      | Skills Folder | Relevant Skills Found                       |
| ------------------------------- | ------------- | ------------------------------------------- |
| `obra/superpowers`              | `skills/`     | 21 skills (superpowers methodology)         |
| `coreyhaines31/marketingskills` | `skills/`     | 30+ marketing skills                        |
| `anthropics/skills`             | `skills/`     | 25 skills (Claude, artifacts, web, testing) |
| `browser-use/browser-use`       | `skills/`     | 6 skills (browser automation, QA, remote)   |
| `dietrichgebert/ponytail`       | `skills/`     | 7 skills (ponytail CSS-in-JS, lazy dev)     |
| `shadcn-ui/ui`                  | `skills/`     | 2 skills (shadcn, migration)                |

---

## Phase 1: Convention Enforcement — Removed Broken Skills

| File                                            | Action     | Reason                                                                                                                |
| ----------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------- |
| skills/typescript/ponytail.md                   | ❌ Deleted  | Wrong description (JS state mgmt), missing convention fields, no body, duplicated automation/ponytail.md              |
| skills/typescript/xlsx.md                       | ❌ Deleted  | Minimal stub, no body, missing convention fields                                                                      |
| skills/anthropic/anthropic-api-integration.md   | ❌ Deleted  | Incomplete frontmatter (missing categories, composes, requires, globs, alwaysApply, anti-patterns, examples), no body |

---

## Phase 2: Fixed Existing Broken Skills

| File                               | Issues Fixed                                                                                                                                                                                                        |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `skills/testing/webapp-testing.md` | Removed duplicated frontmatter+body, fixed broken trailing code fence, added missing convention fields (allowed-tools, composes, requires, globs, alwaysApply, anti-patterns, examples), rewrote to full convention |

---

## Phase 3: New Skills Added (6)

| New Skill                                   | Source                                 | Convention Status                                                       |
| ------------------------------------------- | -------------------------------------- | ----------------------------------------------------------------------- |
| `skills/ui/theme-factory.md`                | anthropics/skills/theme-factory        | ✅ Full convention                                                       |
| `skills/ui/brand-guidelines.md`             | anthropics/skills/brand-guidelines     | ✅ Full convention                                                       |
| `skills/automation/browser-use-qa.md`       | browser-use/browser-use/qa             | ✅ Full convention                                                       |
| `skills/automation/remote-browser.md`       | browser-use/browser-use/remote-browser | ✅ Full convention                                                       |
| `skills/ui/shadcn-migrate-radix-to-base.md` | shadcn-ui/ui/migrate-radix-to-base     | ✅ Full convention                                                       |
| `skills/automation/lazy-dev-mode.md`        | dietrichgebert/ponytail/ponytail       | ✅ Full convention (renamed to avoid collision with CSS-in-JS ponytail)  |

---

## Phase 4: Critical Fixes in Staged Files (10 files)

| File                                                | Critical Issues Fixed                                                                                     |
| --------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `skills/context/find-skills.md`                     | Removed full duplicate of frontmatter+body                                                                |
| `skills/api/mcp-builder.md`                         | Removed tabs, replaced tables with lists, fixed unclosed code fences (``→`), added final newline          |
| `skills/automation/agent-browser.md`                | **Complete rewrite** — removed Russian text, broken frontmatter structure, missing sections, invalid YAML |
| `skills/image/optimization.md`                      | Fixed malformed YAML frontmatter (was single-line with `\n` literals), replaced tables with lists         |
| `skills/popups/modals.md`                           | Fixed malformed YAML frontmatter (single-line with `\n` literals)                                         |
| `skills/git/using-git-worktrees.md`                 | Added missing frontmatter, converted lists to proper format                                               |
| `skills/planning/finishing-a-development-branch.md` | Replaced tables with lists, added languages to code fences (`text`, `bash`)                               |
| `skills/testing/verification-before-completion.md`  | Replaced tables with lists                                                                                |
| `skills/quality/verification-before-completion.md`  | Replaced tables with lists                                                                                |
| `skills/automation/mcp-builder.md`                  | Removed tabs (replaced with spaces)                                                                       |

---

## Convention Compliance

All new and modified skills now follow the canonical convention from `templates/skill.md` + `skills/CONTRACT.md`:

**Frontmatter fields:**

- `name`, `description`, `tier`, `tags`, `category`
- `allowed-tools`, `composes`, `requires`, `globs`, `alwaysApply`
- `anti-patterns`, `examples`

**Body sections:**

- `## Purpose`
- `## When To Use`
- `## Method` (or `## Procedure`/`## Strategy` where appropriate)
- `## Checkpoints`
- `## Done-when`
- `## See also`

**Quality gates:**

- No tables (MD060 alignment issues) — replaced with bullet lists
- No tabs in code blocks — replaced with spaces
- All code fences have language specifiers
- Final newline present
- No `any` types in TypeScript examples
- No orphaned/unclosed code fences

---

## Validation Result

```txt
CLEAN: no issues in fixed files
```

All 6 new skills + 1 rewritten + 10 fixed files pass `npm run validate` with zero issues.

---

## Overlapping Skills Reviewed (Kept Both Versions)

| Skill                          | Our Version                                        | External Version        | Decision                                              |
| ------------------------------ | -------------------------------------------------- | ----------------------- | ----------------------------------------------------- |
| Web Artifacts Builder          | `skills/ui/web-artifacts-builder.md`               | anthropics/skills       | ✅ Ours more detailed                                  |
| Web App Testing                | `skills/testing/webapp-testing.md`                 | anthropics/skills       | ✅ Rewritten to full convention                        |
| Verification Before Completion | `skills/testing/verification-before-completion.md` | obra/superpowers        | ✅ Ours more detailed                                  |
| Shadcn Blocks                  | `skills/ui/shadcn-blocks.md`                       | shadcn-ui/ui/shadcn     | ✅ Different scope                                     |
| Agent Browser                  | `skills/automation/agent-browser.md`               | browser-use/browser-use | ✅ Different focus                                     |
| Ponytail (CSS-in-JS)           | `skills/automation/ponytail.md`                    | dietrichgebert/ponytail | ✅ Different concept (lazy-dev-mode added separately)  |

---

## Files Not Modified (Pre-existing Issues)

The following files have validation errors but were **not part of this task**:

- `skills/quality/receiving-code-review.md` — list formatting, missing newline
- `skills/quality/requesting-code-review.md` — fence language, list formatting, missing newline
- `skills/scss/css-review.md` — missing newline
- `skills/scss/design-tokens.md` — missing newline
- `skills/seo/copywriting.md` — missing newline
- `skills/ui/image-to-code.md` — hard tabs in JS blocks

---

## Summary Statistics

| Metric                              | Count  |
| ----------------------------------- | ------ |
| Skills deleted                      | 3      |
| Skills rewritten                    | 1      |
| Skills newly added                  | 6      |
| Staged files fixed                  | 10     |
| **Total files changed**             | **20** |
| Validation errors in modified files | **0**  |
