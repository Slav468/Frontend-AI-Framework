# Authoring Guide

How to add content to the framework so that all quality gates stay green.
Everything below is enforced mechanically by `npm run validate`, `npm test` and
the release gate (`npm run validate:fast`) — if a gate fails, the guide tells you
which rule you just violated.

## Adding a skill (`skills/<domain>/<name>.md`)

0. **Start from `templates/skill.md`** — copy it to the target path and fill it
   in. The template carries the required frontmatter and canonical sections
   (When To Use / When NOT To Use / Method / Checkpoints / Done-when); deleting
   the frontmatter skeleton is an error.
1. **Read `skills/CONTRACT.md` first.** Skills are deltas over the canonical
   7-step process, not self-contained tutorials — write only what this
   capability adds.
2. **Frontmatter** (`fmcheck`): must contain `name:` and `description:`. The
   description must be specific (`simcheck` rejects lazy frontmatter like
   "Skill reference for X").
3. **Body** (`simcheck`): no stubs, no boilerplate sentinels, no near-duplicate
   of another skill. If you are copying 80% from an existing skill — extend
   that skill or extract shared text into `skills/CONTRACT.md` instead.
   **Sections** (`scan-contract`): every skill must carry `## When To Use`,
   a checkpoints-equivalent (`## Checkpoints` / `## Correctness checklist` /
   `## Verification`) and `## Done-when`; the gate names each file missing one.
4. **Wire it into a trigger** (`coverage.js --check`): every skill must be
   loadable by at least one `triggers/*.yaml` include section. Adding the file
   without wiring fails validation with an ORPHAN error.
5. **Watch the budget** (`coverage.js --check`): the trigger's resolved include
   set must stay under its token budget (35k default, `# budget:` override).
   If you blow the budget, your content is too long or the trigger too broad —
   split the domain or tighten the delta.
6. **Links** (`linkcheck.js`): relative md links and inline-code `.md` refs
   must resolve. Fenced/inline placeholder examples are exempt.

## Adding a rule (`rules/**.md`)

- **Start from `templates/rule.md`** — one-line scope, sectioned bullets, an
  Anti-patterns block where useful.
- Rules are the always-on bar for a topic. Requirements: substantive content
  (`simcheck` scans `rules/`), version-conditioned guidance where the topic
  depends on stack versions (see `rules/frontend/react.md` Step 0 +
  `react-19.md`/`react-18.md` as the pattern), and a trigger include if the rule
  should load dynamically rather than live in the always-on set.

## Adding a workflow (`workflows/**.md`)

Workflows are scenario-specific deltas over `workflows/CONTRACT.md` (Understand
→ Inspect → Plan → Execute → Validate → Review → Report). A workflow that
re-explains the canonical steps is redistributed boilerplate — `simcheck`
rejects duplicates; write only: when to use, category specifics, done-when.

## Adding an agent command (`commands/*.md`)

Plain markdown, no frontmatter required. Structure used across the layer:
`# /command-name`, `## Behavior` (numbered steps with the content to load),
`## Done-when`. Keep it an entry point — reference layers by path, don't
inline them.

## Finishing up (all content types)

```bash
npm run manifest      # resync MANIFEST.json + README inventory counts
npm run validate      # content, format and consistency gates
npm run validate:fast # release gate: adds linkcheck, stylecheck, coverage, count
npm test              # validator test suite
```

Pre-commit runs the release gate (`npm run validate:fast`, the same set plus
`linkcheck`/`stylecheck`); CI re-runs every gate plus the examples build. If
`count.js` reports drift, you forgot step 1 of this block.

### Recommended: auto-run validate after every `.md` edit

In agent environments (Cline/Claude/Cursor) add a **post-edit hook** that runs
`npm run validate` automatically after each markdown write, so failures are
surfaced immediately while the change is fresh. The pre-commit hook remains the
final gate; the post-edit hook makes validation part of the edit loop rather
than an end-of-task surprise.
