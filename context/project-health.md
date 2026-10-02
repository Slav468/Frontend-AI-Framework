# Project Analysis (analyze-project)

## What this repo actually is

`Frontend-AI-Framework` is **not an application**. It is a self-contained,
agent-agnostic library of engineering knowledge ("Cline installation
library") — rules, standards, personas, skills, playbooks, templates,
snippets, checklists, examples, commands and triggers. Its runtime is
`node scripts/*.js` validators (`npm test`-equivalent) + a shell. There is
no buildable app and no real "data flow": the "runtime model" is a
task → trigger → context → skill → validation decision diagram.

- **Stack**: Node ≥18, zero runtime dependencies, markdown/yaml source.
- **Entry points**: `npm run validate` (5 validators), `npm run manifest`,
  and the `triggers/INDEX.md` → trigger YAML → `include` resolution.
- **Data flow**: a task description → keyword/path match against
  `triggers/*.yaml` → load the included slice of rules/skills/standards/
  personas/workflows → apply. The "state" is the `context/` fact files and
  the `MANIFEST.json` inventory.

## Structural health (good)

- Layers are flat, single-purpose top-level dirs (`policies/`, `rules/`,
  `standards/`, `skills/`, `templates/`, `snippets/`, `checklists/`,
  `examples/`, `triggers/`, `context/`).
- Triggers gate loading: a trigger resolves to ~its own slice, not the whole
  framework — the "max ~3 triggers per task" guard in INDEX keeps it lean.
- Content-honesty gate is strong: `mdcheck` (structure), `fmcheck`
  (frontmatter), `refscheck` (every `include`/backtick link resolves — 176
  refs), `yamlcheck`/`simcheck` (stubs/lazy fm/blocks/duplicates) all green.
- README clearly explains the layers, runtime model and content-honesty
  policy.

## Findings (flagged, not fixed per analyze-project scope)

### 1. README inventory table is stale (content-honesty drift)

`npm run manifest` is the stated source of truth, but README's static
"Layer inventory" table does not match it:

| Layer      | README says               | Actual (manifest) |                                                                  |
| ---------- | ------------------------- | ----------------- | ---------------------------------------------------------------- |
| triggers   | 18 files                  | 22 files          | +4 added recently                                                |
| rules      | 51 files                  | 54                |                                                                  |
| skills     | 154 files                 | 148               | −6 after recent culls + my enrichment                            |
| examples   | "7 scenario walkthroughs" | 13 files          | claim overstated — only `examples/crud/` is fully coded (see #2) |
| checklists | not listed                | 11 files          | row missing                                                      |

This is exactly what `policies/context/context-truthfulness.md` warns
against: a static fact drifting from reality. README auto-updates nothing;
the onus is manual.

### 2. `examples/` overstates coverage

README v1.3 claims "examples/ (7 scenario walkthroughs)". Of the 7 example
topics (`admin-panel, authentication, crud, dashboard, design-system,
ecommerce, landing-page`), only **`examples/crud/`** is a full coded
walkthrough (api/components/hooks/tests). The other six are
description-only folders. "Walkthrough" implies end-to-end code — a
consumer cloning it gets 1/7.

### 3. `context/` stays a template, not facts

`context/stack.md`, `project-context.md` etc. are documented as
"fill-in templates"; most contain the schema, not project facts
(`stack.md` is the template verbatim, `project-context.md` is 21 lines of
template). For a _library repo_ this is mostly correct (it has no single
host project to describe), but it means the context lifecycle (`/sync-context`)
is untested here — the feature exists, but with no example project there is
no evidence it runs end-to-end. Low risk, worth a note.

### 4. Playbooks are intentionally slim, but README/INDEX imply more

`playbooks/*.md` are uniformly ~30 lines (scenario specifics + pitfalls +
done-when) by design (commit `00c8c28` "scenario-rich playbooks"). None
exceed 44 lines, so they're deltas over `playbooks/README.md` +
`workflows/CONTRACT.md`. Consistent and green, but the word
"playbook" in README/INDEX sets expectations of a fuller narrative; the
format is actually a tight scenario-card. Not a bug — a clarity gap.

### 5. Standards layer is flat (no subdirs) unlike its peers

`standards/{type}.md` files sit directly (e.g. `standards/seo/seo.md` is
the only subdir; most are `standards/react/react.md`). Contrast `rules/`
and `skills/` which are categorized. Trivial, but inconsistent with the
"feature-based nesting" ethos in `folder-structure.md`.

## Metrics

- 453 `*.md` files; 148 skills; 54 rules; 14 standards; 21 triggers (+INDEX);
  11 checklists. `npm run validate` green.

## Recommendation (next small batch, if continued)

1. **Fix README inventory (#1)** — run `npm run manifest`, paste the
   output table into README, and reword the `examples` claim to
   "example topics (skeletons; `crud` is fully coded)". Pure truthfulness
   win, ~5 min.
2. **Pick one `examples/` topic (e.g. `authentication`)** and make it a
   full coded walkthrough mirroring `examples/crud/` — highest leverage
   because it exercises api/auth/react/nextjs/skills end-to-end and
   proves the trigger→skill→template→snippet wiring actually drives code.
3. Optional polish (#3, #5) if time permits.
