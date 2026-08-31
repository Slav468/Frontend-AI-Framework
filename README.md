# Frontend AI Framework v1.3.3

## What's new in v1.3

- **Cline installation library backported** (~130 files): new top-level layers
  `checklists/` (pre-coding / commit / PR gates), `examples/` (example
  topics; `crud` and `authentication` are fully coded), `prompts/`
  (utility prompts); `rules/frontend` gained
  conditional-stack rules (`react-19`, `react-compiler`) and agent-conduct rules
  (`ai-behavior`, `ai-verification`); 25 new skills, 4 end-to-end workflows,
  14 templates and 9 snippets added.
- **Content upgraded**: the 45 rule files that had been enriched in practice
  during real usage (architecture, frontend, general, styling, ui) now carry
  the detailed in-repo versions instead of thin canonical stubs;
  `personas/senior-frontend-engineer` includes the Working Mode contract.
- Validators stay green and were extended with a **content-honesty gate**: the
  new `simcheck.js` (stubs / lazy frontmatter / redistributed boilerplate /
  duplicates detector) plus the skill/projects validation scripts wired into
  `npm run validate` (see "Content honesty" below).

## What's new in v1.2

- **Canonical library unpacked to the repo root** — `rules/`, `standards/`,
  `personas/`, `skills/`, `workflows/`, `playbooks/`, `templates/`, `snippets/`
  are now first-class top-level layers; every `triggers/*.yaml` include
  resolves literally against them (verified: 89/89 refs).
- The `releases/v0.1–v0.9` archive is gone; original foundation documents were
  kept under `docs/foundation/` (`LICENSE`, `CONTRIBUTING.md`,
  `CODE_OF_CONDUCT.md` promoted to the repo root).
- Validators extended: `mdcheck.js` covers all 420 md files; `releases-mdcheck`
  retired with `releases/`.

## Architecture Upgrade

v1.1 adds:

- **Policies** — non-negotiable constraints (`policies/*`)
- **Triggers** — routing based on paths, keywords or task type (`triggers/*.yaml`)
- **Context** — project-specific facts (`context/*.md`), fill-in templates
- **Commands** — human-invoked task entry points (`commands/*.md`)

## Runtime model

```txt
Task
→ Understand / Clarify   (confirm goal, scope, acceptance — ask if unclear)
→ Trigger
→ Context
→ Persona
→ Relevant Rules
→ Skill
→ Workflow
→ Validation
```

> The **Understand/Clarify** step (via `/clarify-task`) ensures the task is
> understood before building. It also seeds/updates `context/` (`/init-context`
> for greenfield, `/sync-context` for existing repos).

```mermaid
flowchart LR
    T[Task] --> U["Understand / Clarify<br>/clarify-task"]
    U --> TR{Trigger<br>triggers/*.yaml}
    TR --> C[Context<br>project facts]
    TR --> P[Persona<br>review lens]
    TR --> R[Rules<br>version-aware]
    TR --> S[Skill<br>delta over CONTRACT]
    S --> W[Workflow<br>7-step CONTRACT]
    P --> V[Validation<br>checklists + standards]
    R --> V
    W --> V
    V --> D[Done]
```

The trigger resolves a **token-budgeted include set** (rules + skills +
standards + personas, ≤ 35k default) — the agent loads the relevant slice, not
the whole library. Reachability (every skill loadable by ≥ 1 trigger) and the
budget are enforced by `npm run validate`.

## Install into an agent

```bash
npm run install:agent -- cline    # also: claude | cursor | codex | gemini
npm run install:cline -- --global # one copy in ~/.cline/ shared by all projects
npm run doctor                    # verify the installed copy
```

Install path resolution: CLI flag → env var (`CLINE_HOME`, `CLAUDE_HOME`,
`CURSOR_HOME`, `CODEX_HOME`, `GEMINI_HOME`) → platform default. For Cline,
`install:cline` also exports the 162 skills to `~/.cline/skills/<name>/SKILL.md`
(the format the Cline UI reads).

## Tooling

| Command                                      | Purpose                                                        |
| -------------------------------------------- | -------------------------------------------------------------- |
| `npm run validate` / `npm run validate:fast` | 8 content validators (sequential / parallel)                   |
| `npm test`                                   | validator test suite                                           |
| `npm run coverage:html`                      | HTML coverage dashboard → `docs/coverage-report.html`          |
| `npm run adr "<Title>"`                      | create a numbered ADR in `docs/adr/`                           |
| `npm run context:detect`                     | auto-fill `context/stack.md` from the project's `package.json` |
| `npm run release -- --changelog <section>`   | move conventional commits into a CHANGELOG section             |
| `npm run export:cline-skills`                | convert skills to the Cline UI format                          |

Full command reference: [USAGE.md](USAGE.md) · [USAGE.en.md](USAGE.en.md).

Full usage guide: [USAGE.md](USAGE.md) (RU) · [USAGE.en.md](USAGE.en.md) (EN).

## Layer inventory

| Layer       | Purpose                                               | Count     |
| ----------- | ----------------------------------------------------- | --------- |
| policies/   | always-on, non-negotiable                             | 17 files  |
| triggers/   | topic routing (paths/keywords) + INDEX                | 22 files  |
| context/    | project facts (fill-in templates + sourcing)          | 10 files  |
| commands/   | `/`-style task entry points                           | 19 files  |
| rules/      | coding & process rules (enriched library)             | 55 files  |
| standards/  | verifiable quality standards                          | 14 files  |
| personas/   | expert-reviewer perspectives                          | 21 files  |
| skills/     | focused capability guides (delta over CONTRACT)       | 164 files |
| workflows/  | repeatable processes                                  | 50 files  |
| playbooks/  | end-to-end scenario playbooks (scenario-specific)     | 31 files  |
| templates/  | scaffolding templates                                 | 38 files  |
| snippets/   | drop-in code snippets                                 | 54 files  |
| checklists/ | verification gates (coding / commit / PR / release)   | 11 files  |
| examples/   | example topic skeletons (crud fully coded)            | 37 files  |
| prompts/    | utility prompts                                       | 9 files   |
| docs/       | authoring guides + foundation docs                    | 27 files  |
| adapters/   | platform bridges (cli, cursor, codex, claude, gemini) | 5 files   |

> Counts are generated by `npm run manifest` (`scripts/count.js`); when they
> drift from the table above the repository is out of sync.

## Content honesty

The repository validates not just structure but content substance:

- `npm run validate` runs five gates: `mdcheck` (structure), `fmcheck`
  (frontmatter), `refscheck` (trigger include refs), `yamlcheck` (trigger YAML
  shape) and `simcheck` (content-honesty: stub files, lazy frontmatter,
  redistributed boilerplate, near-duplicate bodies).
- `npm run skillify` collapses any new skill that copies the generic workflow
  into a delta over `skills/CONTRACT.md` (idempotent; `--dry-run` to preview).
- `npm run scenarioify` regenerates playbook bodies from typed scenario data;
  add a missing scenario to `scripts/scenarioify-data.js` / `-data2.js`.
- `npm run manifest` regenerates `MANIFEST.json` counts — run it after adding
  or removing files so the inventory table above stays truthful.

Fail fast: a stub or duplicate entering `skills/`, `standards/` or `playbooks/`
fails `npm run validate`.

## Agent behavior

`policies/behavior/*` shape general agent conduct (beyond frontend specifics):

- **anti-sycophancy** — never just agree; verify and push back with evidence.
- **complexity-minimalism** — smallest maintainable solution; avoid over-engineering.
- **verification-before-completion** — never claim "done" on assumption; show evidence.
- **test-driven** — write tests first where the project's test setup supports it.

`triggers/behavior.yaml` activates these when a request is about process,
planning, simplicity, testing, or correctness. `/debug` follows a systematic
root-cause cycle (reproduce → isolate → fix → verify).

## Frontend skills layer

`skills/ui/*` and `skills/scss/*` extend the canonical library skills (merged
from v0.5) with techniques inspired by the best community skills:

- **frontend-design** — choose a distinctive aesthetic direction before code and
  avoid generic "AI slop" (palette, type, signature element, copy).
- **responsive-layout** — modern adaptive layouts: container queries, fluid
  typography (`clamp()`), CSS Grid auto-fit, mobile-first breakpoints.
- **animations** — animation performance: compositor-only properties, avoiding
  layout thrashing, scroll-linked motion, blur-filter costs, reduced motion.
- **tailwind-theme-builder** — token-driven Tailwind theming (v4 `@theme` / v3
  config), dark mode, no token drift.
- **web-artifacts-builder** — assemble multi-file React+Tailwind+shadcn artifacts
  and bundle to a single HTML.
- **shadcn-blocks** — reuse accessible component/section blocks over rebuilding.
- **product-showcase** — present a product clearly (hero, proof, pricing, CTA).

These are wired into `triggers/ui.yaml` and `triggers/scss.yaml` and referenced by
`/create-page` and `/implement-figma`.

## Triggers

`triggers/*.yaml` map a `match` (paths + keywords) to the `include` set of
rules/skills/standards/personas/workflows to load. This is how the framework
stays dynamic — load only the relevant slice per task.

## Commands ↔ wiring

Each `commands/*.md` lists the policies/triggers/context/skills it activates and
a "Done-when" gate. Examples: `/create-component`, `/create-feature`,
`/review-code`, `/security-audit`, `/a11y-audit`, `/prepare-release`.

## Context lifecycle

`context/` is a sourced, verifiable set of project facts, not a place to guess:

- **Greenfield** (`/init-context`) — agent asks a short, high-impact set of
  questions and records the answers; what is not stated stays `needs human`.
- **Existing repo** (`/sync-context`) — agent extracts facts from code/configs
  (`package.json`, configs, structure, services) and tags each `confirmed from:`.
- **Per task** (`/clarify-task`) — agent asks only the unclear, high-impact
  questions to confirm goal/scope/acceptance before building, and can update
  `context/` from the answers.

Two policies keep this honest: `policies/context/context-truthfulness.md`
(never fabricate facts; mark `confirmed from:` / `needs human`) and
`policies/context/clarify-policy.md` (ask only what matters, ≤5, one batch,
don't interrogate).

## Adapters

`adapters/*/README.md` translate the same runtime model to each CLI (Cline,
Cursor, Codex, Claude Code, Gemini CLI) as a compact always-on file + on-demand
loading.
