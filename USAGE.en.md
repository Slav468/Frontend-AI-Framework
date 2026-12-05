# Frontend AI Framework — Usage Guide

Language: English

> Framework version: **v1.11.0**. This document is the single entry point: it
> explains the project to both a human and an AI agent. For a short overview
> and "what's new" see [README.md](README.md); change history lives in
> [CHANGELOG.md](CHANGELOG.md). Русская версия: [USAGE.md](USAGE.md).

## Contents

- [Frontend AI Framework — Usage Guide](#frontend-ai-framework--usage-guide)
  - [Contents](#contents)
  - [What this is](#what-this-is)
  - [Requirements](#requirements)
  - [Quick start](#quick-start)
  - [Installing into an AI agent](#installing-into-an-ai-agent)
    - [Supported agents](#supported-agents)
    - [Install modes: per-project and global](#install-modes-per-project-and-global)
    - [Exporting skills to the Cline UI](#exporting-skills-to-the-cline-ui)
    - [What exactly gets copied](#what-exactly-gets-copied)
    - [Updating and verifying](#updating-and-verifying)
  - [How it works at task time](#how-it-works-at-task-time)
  - [Framework layers](#framework-layers)
  - [Triggers: task routing](#triggers-task-routing)
  - [Commands](#commands)
  - [Project context](#project-context)
    - [Technology versions](#technology-versions)
    - [Version resolution](#version-resolution)
  - [Skills, standards, workflows, playbooks](#skills-standards-workflows-playbooks)
  - [Agent behavior](#agent-behavior)
    - [Model choice by task type](#model-choice-by-task-type)
  - [npm scripts reference](#npm-scripts-reference)
  - [Validators and quality gates](#validators-and-quality-gates)
  - [Programmatic API](#programmatic-api)
  - [Adding content](#adding-content)
  - [Troubleshooting](#troubleshooting)
  - [Real-agent verification status](#real-agent-verification-status)
  - [Platforms](#platforms)
  - [Environment variables](#environment-variables)
  - [Quick contract for AI agents](#quick-contract-for-ai-agents)
  - [Where to go next](#where-to-go-next)
  - [FAIF v2 routing and project intelligence](#faif-v2-routing-and-project-intelligence)
  - [FAIF v2.1 routing improvements](#faif-v21-routing-improvements)
  - [Verification Engine v2](#verification-engine-v2)
  - [v2.5 agent runtime bootstrap](#v25-agent-runtime-bootstrap)
  - [v2.6 agent execution contract](#v26-agent-execution-contract)
  - [v2.7 impact and risk engine](#v27-impact-and-risk-engine)
  - [v2.8 Convention and dependency intelligence](#v28-convention-and-dependency-intelligence)
  - [v2.9 constraints and self-review](#v29-constraints-and-self-review)
  - [v2.10 decision and regression learning](#v210-decision-and-regression-learning)
  - [v2.11 regression registry and decision reconciliation](#v211-regression-registry-and-decision-reconciliation)
  - [v2.12 adaptive validation and evidence quality](#v212-adaptive-validation-and-evidence-quality)
    - [v2.13 Validation Policy Learning](#v213-validation-policy-learning)
  - [v2.14 Regression Dispatcher and validation outcome attribution](#v214-regression-dispatcher-and-validation-outcome-attribution)
  - [v2.15 causal evidence graph and validation portfolio](#v215-causal-evidence-graph-and-validation-portfolio)
  - [v2.17 experiment design and provenance reconciliation](#v217-experiment-design-and-provenance-reconciliation)
  - [v2.18 experiment execution evidence and statistical outcomes](#v218-experiment-execution-evidence-and-statistical-outcomes)
  - [v2.19 experiment reproducibility and evidence quality gates](#v219-experiment-reproducibility-and-evidence-quality-gates)
  - [v2.20 replication scheduling and evidence lifecycle](#v220-replication-scheduling-and-evidence-lifecycle)
  - [v2.21 replication queue and evidence retention](#v221-replication-queue-and-evidence-retention)
  - [v2.22 replication worker contract and evidence archive index](#v222-replication-worker-contract-and-evidence-archive-index)
  - [v2.23 — Worker Result Reconciliation + Archive Integrity](#v223--worker-result-reconciliation--archive-integrity)

## What this is

**Frontend AI Framework** is not a code library and not an application. It is
an agent-agnostic knowledge base for AI agents that write frontend code: rules,
standards, skills, workflows, playbooks, templates and snippets that the agent
loads in "slices" (per task topic), never as a whole.

The framework plugs into Cline, Claude Code, Cursor, Codex CLI and Gemini CLI
via adapters (`adapters/*/README.md`). The key idea: **the agent loads only the
relevant slice**, capped by a token budget (35k by default), not the entire
library.

What it is **not**:

- not a runtime dependency of your application — nothing lands in
  `node_modules`;
- not a code generator — it is the rules and processes the agent follows
  when writing code;
- not a replacement for lint/CI — on the contrary, the framework **requires**
  the agent to run the project's own checks (build/lint/typecheck/test) and
  report facts, not assumptions.

## Requirements

- Node.js **≥ 22.13** (the `engines` field in `package.json`; the floor comes
  from the examples toolchain — vitest 4 / jsdom 30);
- npm — everything runs through `npm run ...`;
- one of the supported agents: Cline, Claude Code, Cursor, Codex CLI,
  Gemini CLI.

## Quick start

```bash
# 1. get the repository (clone it anywhere — it is the "distribution")
git clone https://github.com/Slav468/Frontend-AI-Framework.git
cd Frontend-AI-Framework

# 2. make sure the repository is intact (all validators green)
npm run validate

# 3. install into your project for the agent you use
npm run install:agent -- cline /path/to/your/project

# 4. verify the install
npm run doctor /path/to/your/project/.cline
```

Then open your project in the agent and work as usual: policies and rules are
picked up automatically, and files from `commands/` become slash commands
(e.g. `/create-component`, `/review-code`, `/debug`).

## Installing into an AI agent

Installer: `node scripts/install-agent.js <adapter> [targetDir]` (wrapper —
`npm run install:agent -- <adapter> [targetDir]`); `targetDir` defaults to the
current directory.

### Supported agents

| Adapter   | Installed to                         | Layout specifics                                                                                                                                                             |
| --------- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cline`   | `<project>/.cline/`                  | `policies` → `rules/policies`, `commands` → `commands`; skills are global-only                                                                                               |
| `claude`  | `<project>/.claude/`                 | `policies` → `rules/policies`                                                                                                                                                |
| `cursor`  | `<project>/.cursor/`                 | `policies` → `rules/policies`                                                                                                                                                |
| `codex`   | `<project>/.agents/framework/`       | `policies` → `rules/policies`                                                                                                                                                |
| `gemini`  | `<project>/.gemini/framework/`       | `policies` → `rules/policies`                                                                                                                                                |
| `copilot` | `<project>/.github/` + `~/.copilot/` | **native-config-only**: `policies/rules/skills/…` layers are not copied; only the instructions and agent Copilot auto-loads are written (see `docs/COPILOT-INSTALLATION.md`) |

> An adapter is FAIF's identifier (`cline`, `copilot`, …), not the executable
> name. For Cursor the adapter is `cursor` while the CLI is `cursor-agent` (see
> the Environment variables section and `docs/AGENT-DETECTION-READINESS.md`). The
> CLI may not be installed on your machine: FAIF configures an agent, it does not
> install one.

### Install modes: per-project and global

```bash
npm run install:agent -- cline         # layers → <project>/.cline/ (isolated)
npm run install:global                 # layers → ~/.cline/ (one copy for all projects)
npm run install:cursor                 # layers → <project>/.cursor/ + skills → <project>/.cursor/skills/
npm run install:cursor -- --global     # layers → $CURSOR_HOME, skills → ~/.cursor/skills/ (core)
```

- **per-project** — rules and workflows are isolated inside the project; use
  when different projects need different rules.
- **global** — a single copy shared by all projects; easier to maintain. For
  Cline, a global install copies only the layers it natively consumes:
  `rules/` (with `policies` → `rules/policies`), `workflows/` and skills in
  the UI format. The remaining layers (`context`, `personas`, `standards`,
  etc.) install per-project or come from the repository.
- **Cursor** — a per-project install additionally exports every skill in the
  native Agent Skills format into `<project>/.cursor/skills/`; a global
  install exports the core tier into `~/.cursor/skills/` (the root Cursor
  scans on every platform — `CURSOR_HOME` is not used for skills: it names
  the user-data directory, `%APPDATA%/Cursor` by default on Windows).

The install path is resolved by priority: CLI flag → environment variable →
platform default. Environment variables: `CLINE_HOME`, `CLAUDE_HOME`,
`CURSOR_HOME`, `CODEX_HOME`, `GEMINI_HOME`.

### Exporting skills to the Cline UI

The Cline UI reads skills only from `~/.cline/skills/<name>/SKILL.md`, so
`install:global` automatically runs `export-to-cline.js --global --prune`
after copying layers (to the global home; a per-project install never
touches the global catalog; stale skill dirs are pruned). The framework's
161 skills are converted to the Cline UI format. Manual run and options:

```bash
npm run export:cline-skills              # export to the global Cline home
npm run export:cline-skills -- --dry-run # preview without writing
npm run export:cline-skills -- --stats   # breakdown by category and tier
```

**Tiers.** Each skill carries an optional frontmatter field `tier:`
(`core` | `extended`, default `extended`). An export to the global home
takes only the core tier by default to keep the UI navigable; the full set —
with `--tier all` (or `FAIF_EXPORT_TIER=all` on install). For the live
core/extended counts, use `--stats` rather than a number written here:

```bash
npm run export:cline-skills -- --stats             # breakdown by category and tier
npm run export:cline-skills -- --global            # core only
npm run export:cline-skills -- --global --tier all # everything
npm run export:cline-skills -- --tier extended     # extended only
npm run export:cline-skills -- --global --tier all  # all 161
npm run export:cline-skills -- --tier extended   # extended only
```

### Exporting skills to Cursor

Cursor reads skills in the open Agent Skills format (`agentskills.io`) from
`<project>/.cursor/skills/<category>/<name>/SKILL.md` and `~/.cursor/skills/`,
walking the root recursively — category folders are supported. `install:cursor`
runs the conversion automatically: per-project → all tiers into
`<project>/.cursor/skills/`, global → the core tier into `~/.cursor/skills/`.
Manual run and options:

```bash
npm run export:cursor-skills               # all skills → ~/.cursor/skills/
npm run export:cursor-skills -- --dry-run  # preview without writing
npm run export:cursor-skills -- --global   # core tier only
npm run export:cursor-skills -- --prune    # drop stale FAIF exports
```

`--prune` removes only directories carrying the FAIF export marker — skills
you wrote yourself in the same root are never touched.

### What exactly gets copied

Only the layers the agent consumes are copied: `policies`, `rules`, `skills`,
`standards`, `personas`, `workflows`, `playbooks`, `checklists`, `commands`,
`triggers`, `context`. **Not** copied: `docs/`, `templates/`, `examples/`,
`scripts/` — those belong to the distribution repository, not to the agent's
working files.

Install properties:

- only framework-owned paths are overwritten — your own project rules survive
  an upgrade;
- a stamp `<adapter-root>/agent-version.json` is written (framework version,
  git SHA, per-layer file counts) — `doctor` uses it to verify the copy.

### Updating and verifying

```bash
npm run install:agent -- cline   # reinstall on top (this is also the update path)
npm run doctor                   # auto-detect .cline/.claude/.cursor/.gemini/.agents
```

`doctor` compares on-disk file counts against the stamp and, for the Cline
layout, checks that all trigger include refs still resolve. For adapters whose
skills arrive by export (ZCode, Cursor, global Cline) the stamp records the
export directory, and `doctor` compares it with the framework's skill catalog
by name: a catalog skill missing from the export, or an exported skill the
framework no longer has, is drift. Exit code 1 means the install is stale or
broken → reinstall with the same `install:agent` command.

## How it works at task time

```txt
Task
→ Understand / Clarify  (/clarify-task: goal, scope, acceptance — ask if unclear)
→ Trigger               (triggers/*.yaml: task topic → file slice)
→ Context               (context/*.md: project facts)
→ Persona               (personas/*.md: lens + its own skills/rules/adjacent kit in frontmatter)
→ Rules                 (rules/*.md: the quality bar)
→ Skill                 (skills/*.md: delta over skills/CONTRACT.md)
→ Workflow              (workflows/*.md: 7-step CONTRACT)
→ Validation            (checklists/ + standards/)
```

The trigger resolves a **token-budgeted include set** (rules + skills +
standards + personas, ≤ 35k by default) — the agent loads the relevant slice,
not the whole library. Reachability (every skill loadable by at least one
trigger) and the budget are enforced mechanically by `npm run validate`.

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

## Framework layers

| Layer         | Purpose                                                 | Files |
| ------------- | ------------------------------------------------------- | ----- |
| `policies/`   | always-on, non-negotiable constraints                   | 27    |
| `triggers/`   | topic routing (paths/keywords) + INDEX                  | 36    |
| `context/`    | project facts (fill-in templates + sourcing markers)    | 15    |
| `commands/`   | slash commands — task entry points                      | 23    |
| `rules/`      | coding & process rules (enriched library)               | 57    |
| `standards/`  | verifiable quality standards                            | 14    |
| `personas/`   | expert-reviewer perspectives                            | 22    |
| `skills/`     | focused capability guides (delta over CONTRACT)         | 334   |
| `workflows/`  | repeatable processes                                    | 51    |
| `playbooks/`  | end-to-end scenario playbooks                           | 31    |
| `templates/`  | scaffolding templates for new content                   | 43    |
| `snippets/`   | drop-in code snippets                                   | 54    |
| `checklists/` | verification gates (coding / commit / PR / release)     | 11    |
| `examples/`   | example topics (`crud` is fully coded)                  | 46    |
| `prompts/`    | utility prompts                                         | 9     |
| `docs/`       | authoring guides + foundation documents                 | 276   |
| `adapters/`   | platform bridges (cline, cursor, codex, claude, gemini) | 6     |

The counts are generated by `npm run manifest` (`scripts/count.js`) — a drift
against `MANIFEST.json` means the repository is out of sync.

## Triggers: task routing

`triggers/*.yaml` maps a task topic (paths + keywords) to the set of files to
load. The full topic index is [triggers/INDEX.md](triggers/INDEX.md).

Routing rules for the agent:

1. Match the task to **one or two** triggers: by file paths first, then by
   keywords.
2. Read that trigger's `include` set and load those files.
3. A task spanning several topics (e.g. form + a11y + React) — merge the
   include sets and deduplicate.
4. Do not load more than ~3 triggers per task; if nothing matches, use the
   general rules + `personas/senior-frontend-engineer.md`.

## Commands

`commands/*.md` are task entry points. Each command has `## Behavior` (steps +
which layers to load) and `## Done-when` (a verifiable finish condition). A
supported agent surfaces them as slash commands.

| Command              | What it does                                                              |
| -------------------- | ------------------------------------------------------------------------- |
| `/analyze-project`   | analyze the project's structure and conventions                           |
| `/clarify-task`      | clarify goal/scope/acceptance before building                             |
| `/init-context`      | initialize `context/` for a new (greenfield) project                      |
| `/sync-context`      | extract facts from an existing repository into `context/`                 |
| `/create-component`  | create a component following project conventions                          |
| `/create-feature`    | plan and build a feature                                                  |
| `/create-form`       | create a form (validation, states, a11y)                                  |
| `/create-page`       | create a page (layout, SEO, states)                                       |
| `/implement-figma`   | implement a Figma mockup                                                  |
| `/refactor`          | refactor without changing behavior                                        |
| `/debug`             | systematic debugging: reproduce → isolate → fix → verify                  |
| `/review-code`       | code review                                                               |
| `/a11y-audit`        | accessibility audit                                                       |
| `/performance-audit` | performance audit                                                         |
| `/security-audit`    | security audit                                                            |
| `/doctor`            | verify the installed framework copy                                       |
| `/prepare-release`   | prepare a release                                                         |
| `/write-docs`        | docs from confirmed context, not invention                                |
| `/write-markdown`    | markdown per project conventions (with mandatory validation)              |
| `/onboard`           | stack interview: fill `context/stack.md` with `confirmed from: user` tags |
| `/report-gap`        | record a skill/rule gap into `docs/gaps.md`                               |

## Project context

`context/` is a sourced, verifiable set of project facts, not a place to guess.
Two sourcing markers: `confirmed from:` (confirmed by a source) and
`needs human` (must be clarified with a human).

- **New project** — `/init-context`: the agent asks a short set of high-impact
  questions and records the answers; whatever is not stated stays
  `needs human`.
- **Existing repository** — `/sync-context`: the agent extracts facts from code
  and configs (`package.json`, configs, structure, services), each tagged
  `confirmed from:`.
- **Per task** — `/clarify-task`: only the unclear, high-impact questions
  (≤ 5, one batch, not an interrogation) — goal / scope / acceptance criteria;
  the answers can update `context/`.

Two policies keep this honest: `policies/context/context-truthfulness.md`
(never fabricate facts) and `policies/context/clarify-policy.md` (ask only
what matters).

### Technology versions

The binding, always-loaded policy is `policies/dependencies/version-policy.md`
(wired through `alwaysOn` in `config/routing-v2.json`, so it applies to every task
context). Its rule: **existing dependency versions are preserved** — the agent does
not upgrade or downgrade React/Next.js/TypeScript/Vitest/ESLint/Sass on its own,
does not change a major "to be modern", and does not swap a package for an
alternative the task did not ask for. A version change is legitimate only when the
task requires it, the user explicitly approved it, or it fixes a specific
compatibility/build failure and that is written down. For a new project versions are
not picked from memory: official scaffold/package manager → compatible set →
re-read the versions that actually landed.

The expanded hierarchy lives in `rules/general/tech-versions.md`: (1) an explicit
user instruction → (2) the installed versions from `package.json` and the lockfile
→ (3) decisions locked in `context/stack.md` → (4) latest stable, greenfield only.
The agent must verify the installed version before using that version's APIs and
must not mix majors (React 18/19 deltas live in separate rule files). The resolved
policy is recorded in the `Versions policy` row of `context/stack.md` — question #7
in `/onboard`.

SCSS variables are split unambiguously in `rules/styling/scss.md`: runtime/design
tokens are CSS custom properties (`var(--color-primary)`); Sass variables are
compile-time only (media queries, grid maths, mixin defaults); breakpoints stay Sass
variables because custom properties are invalid in media-query conditions;
component-local constants remain allowed. Duplicating an existing token's value in a
component is forbidden.

### Version resolution

The canonical registry of supported technologies is
`config/technology-baseline.json` (majors, detection source, rule families,
compatibility groups, known conflicts). It pins **no** versions: the project
dictates its own.

```bash
npm run resolve:versions      # declared/resolved/major/source + selected rule family
faif versions --json          # the same through the CLI
npm run verify:dependencies   # gate: did dependencies change, and was it allowed
```

Priority: **resolved** (lockfile) → **declared** (manifest) → **unknown**. An
unknown version stays unknown and gets generic guidance — a major is never
inferred. Version-gated rule families are selected by the resolved major, not by
which major happens to be newer. The dependency gate compares the manifest with
`.faif/dependency-baseline.json` (or the committed manifest) and fails on an
unauthorised change; `--allow` or `FAIF_ALLOW_DEPENDENCY_CHANGE=1` authorises.
Nothing is installed or upgraded: the resolver observes and classifies only.

## Skills, standards, workflows, playbooks

All of these are **deltas** over contracts, not self-contained tutorials:

- `skills/CONTRACT.md` — the canonical 8-step process: Inspect → Conventions →
  Reuse → Define → Implement → Validate → Review → Report. A skill adds only
  "when to use / category checkpoints / done-when".
- `workflows/CONTRACT.md` — the canonical 7 steps: Understand → Inspect → Plan
  → Execute → Validate → Review → Report.
- `standards/` — verifiable quality standards; `playbooks/` — end-to-end
  scenarios (bodies are regenerated by `npm run scenarioify` from typed data).

## Agent behavior

`policies/behavior/*` shape the agent's general conduct (activated via
`triggers/behavior.yaml`):

- **anti-sycophancy** — never just agree; verify and push back with evidence;
- **complexity-minimalism** — the smallest maintainable solution; no
  over-engineering;
- **verification-before-completion** — never claim "done" without shown
  evidence;
- **test-driven** — write tests first where the project's test setup supports
  it.

Separately: `/debug` follows the cycle "reproduce → isolate → fix → verify",
and the report must teach — root cause with evidence, why the fix works, and
a recurrence guard.

### Model choice by task type

The framework is agent-agnostic (adapters for Cline/Codex/Claude/Cursor/Gemini),
but not every task deserves the same model:

- **Strong model** — architecture and large refactors, security and
  accessibility audits, hard debugging on unfamiliar code. A wrong step here is
  more expensive than the token premium.
- **Cheap/fast model** — routine with a deterministic contract: formatting,
  string work, plain CRUD on existing patterns, code search. Skills/triggers
  work the same; delegate what needs no reasoning.
- **Don't mix within one task**: switching the model mid-task breaks the
  consistency of edits — keep one model per task.
- Quality gates (`/review`, evals, `ai-verification`) catch mistakes on a cheap
  model for less than a big model on every task.

## npm scripts reference

| Script                                     | Purpose                                                                                              |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| `npm run validate`                         | content, format and consistency: markdownlint, fmcheck, refscheck, yamlcheck, simcheck, consistency, ESLint, Stylelint, Prettier |
| `npm run validate:fast`                    | release gate: 16 validators, including linkcheck, stylecheck, coverage, evals, count (`scripts/validate-parallel.js`) |
| `npm run validate:cline`                   | refscheck for the cline layout                                                                       |
| `npm run validate:cursor`                  | refscheck for the cursor layout                                                                      |
| `npm run install:agent -- <adapter> [dir]` | install the framework into an agent's project                                                        |
| `npm run install:global`                   | Cline install to `~/.cline` (+ automatic core-skill export to the global home)                       |
| `npm run install:cursor [-- --global]`     | Cursor install (+ automatic export in the Agent Skills format; global exports the core tier)         |
| `npm run export:cline-skills`              | convert skills to the Cline UI format (`--dry-run`, `--stats`, `--tier core\|extended\|all`)         |
| `npm run export:cursor-skills`             | convert skills to the Agent Skills format (`--dry-run`, `--stats`, `--tier`, `--prune`)              |
| `node scripts/detect-context.js [--deep]`  | auto-fill `context/stack.md` from the project's `package.json`                                       |
| `npm run context:engine -- "<task>"`       | minimal context slice for the task (`--path <file>`, `--json`)                                       |
| `npm run report-gap`                       | interactively record a skill/rule gap into `docs/gaps.md`                                            |
| `npm run onboard`                          | stack interview for a new project → `context/stack.md` (then `detect-context --deep`)                |
| `npm run health`                           | aggregated repo health check: scripts, version/release drift, MANIFEST sync, artifacts               |
| `npm run evals:check`                      | validate the eval catalog in `docs/evals/` (required sections + resolvable skill refs)               |
| `npm run evals:run`                        | eval harness: list evals, generate a result file per run, `--score` trend                            |
| `npm run coverage`                         | skill reachability and trigger token-budget report                                                   |
| `npm run coverage:check`                   | the same in check mode (exit 1 on violations)                                                        |
| `npm run coverage:html`                    | HTML coverage dashboard → `docs/coverage-report.html` (`--open`, `--out`)                            |
| `npm run coverage:dev`                     | local server to view the dashboard (`localhost:3000`)                                                |
| `npm run adr "<Title>"`                    | create a new ADR in `docs/adr/` with auto-numbering                                                  |
| `npm run doctor [dir]`                     | verify an installed copy against its `agent-version.json` stamp                                      |
| `npm run runtime -- --project=<dir> --task="..."` | one lifecycle run: route → context → implement → verify → rework (`--implement-command`, `--rework-command`, `--rework-mode`, `--max-attempts`) |
| `npm run runtime:json`                     | the same run, JSON result                                                                            |
| `npm run runtime:integrity -- --project=<dir> --check` | integrity of the run artefacts (events, hashes, final state)                            |
| `npm run runtime:long-run -- --duration-ms=10000 --stale-ms=500` | long-run harness: the owner keeps the lock, a contender gets `RUNTIME_BUSY`  |
| `npm run agent:run`                        | run through `agent-executor.js --input=task.json` (the `prepare`/`verify`/`judge`/`rework` step is the `command` field of that file) |
| `npm run agent:health`                     | health of the agent registry records (`agent-registry.js --health`)                                  |
| `npm run risk:json`                        | task risk profile as JSON (text form: `npm run risk`)                                                |
| `npm run constraints -- --task="..."`      | project constraint engine: risk/impact and violations (JSON form: `npm run constraints:json -- --task="..."`) |
| `npm run self-review`                      | self-review of the result against the constraints (JSON form: `npm run self-review:json`)            |
| `npm run release`                          | release: stamps `(unreleased)` sections, bumps the version, commits and tags (`--dry-run` available) |
| `npm run release -- --changelog <section>` | move conventional commits into a CHANGELOG section (`Added`/`Fixed`/`Breaking`)                      |
| `npm run manifest`                         | regenerate `MANIFEST.json` and README inventory counts                                               |
| `npm test`                                 | validator test suite (`scripts/test/run-tests.js`)                                                   |
| `npm run test:examples`                    | examples CI (`examples/run-ci.js`)                                                                   |
| `npm run type-check:examples`              | `tsc --noEmit` over the examples                                                                     |
| `npm run skillify`                         | collapse a skill that copies the generic workflow into a CONTRACT delta (`--dry-run`)                |
| `npm run scenarioify`                      | regenerate playbook bodies from typed scenario data                                                  |

## Validators and quality gates

| Gate            | What it checks                                                                                                          |
| --------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `fmcheck`       | required frontmatter (`name:`, `description:`) where required                                                           |
| `refscheck`     | all trigger include refs resolve literally against the layers                                                           |
| `yamlcheck`     | trigger YAML shape                                                                                                      |
| `simcheck`      | content honesty: stub files, lazy frontmatter, redistributed boilerplate, near-duplicates                               |
| `scan-contract` | CONTRACT sections per skill: When To Use, Checkpoints, Done-when                                                        |
| `linkcheck`     | internal links and inline-code `.md` refs resolve                                                                       |
| `coverage`      | reachability (every skill loadable by ≥ 1 trigger) + token budget (35k)                                                 |
| `count`         | `MANIFEST.json` matches the real file counts                                                                            |

The gates: pre-commit (`.githooks/pre-commit` → `npm run validate:fast`) and CI
(`.github/workflows/validate.yml`: `npm run validate`, `npm run markdown`,
`npm test`, `npm run health`, the security and architecture audits, `evals:ci`,
the `examples/` gate and a `MANIFEST.json` freshness diff). A stub or duplicate
entering `skills/`, `standards/` or `playbooks/` fails `npm run validate` —
fail fast.

## Programmatic API

The validators and the catalog are also available as functions from
`scripts/lib.js` (for CI jobs, editors and dashboards), not only via the CLI:

```js
const lib = require('./scripts/lib.js');

// validators → { ok, code, stdout, stderr }
lib.validate.markdownlint(); // markdownlint
lib.validate.count(); // MANIFEST.json cross-check
lib.validate.staleness({ strict: true, maxAgeDays: 30 });
lib.validate.all(); // the full gate, same as npm run validate

// catalog (read-only)
lib.catalog.summary(); // { name, version, counts }
lib.catalog.evals(); // { releaseDate, rows } — eval freshness
lib.catalog.trendMarkdown(); // markdown trend table

// install
lib.install.agents(); // ["cline", "claude", "cursor", ...]
lib.install.installAgent('cline'); // writes to the target directory!
```

CLI behavior of the scripts is unchanged — `lib` spawns the same scripts and
returns their exit code and output; the single source of truth stays the same.

## Adding content

The full guide is [docs/AUTHORING.md](docs/AUTHORING.md). In short:

1. **Skill** (`skills/<domain>/<name>.md`) — start from `templates/skill.md`,
   read `skills/CONTRACT.md`, write only the delta, wire it into a trigger
   (otherwise the validator reports ORPHAN), keep the token budget.
2. **Rule** (`rules/**.md`) — from `templates/rule.md`; version-conditioned
   guidance when the topic depends on stack versions
   (see `rules/frontend/react.md`).
3. **Workflow** (`workflows/**.md`) — a delta over `workflows/CONTRACT.md`
   without repeating the generic steps.
4. **Command** (`commands/*.md`) — structure: `# /name`, `## Behavior`,
   `## Done-when`; reference layers by path, don't inline them.

Final steps (all content types):

```bash
npm run manifest
npm run validate
npm test
```

## Troubleshooting

| Symptom                                   | Cause                                             | Fix                                              |
| ----------------------------------------- | ------------------------------------------------- | ------------------------------------------------ |
| `doctor`: DRIFT DETECTED                  | files added/removed after the install             | `npm run install:agent -- <adapter>`             |
| validator: ORPHAN                         | skill/standard not wired into any trigger         | add an include to the fitting `triggers/*.yaml`  |
| validator: budget exceeded                | a trigger's include set exceeded the token budget | tighten the skill or split the domain            |
| validator: stub / duplicate / boilerplate | a thin file or copied text                        | write a real delta; shared text goes to CONTRACT |
| validator: missing inline ref             | a broken inline `.md` reference                   | fix the path                                     |
| `count.js`: drift                         | files added/removed without updating the manifest | `npm run manifest`                               |
| pre-commit rejected the commit            | at least one gate failed                          | fix per the output, commit again                 |

## Real-agent verification status

FAIF does not claim that a full lifecycle with a real external agent has been
completed. The actual state:

| What                                                               | Status                                                                       |
| ------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| Internal E2E (`npm test`, `scripts/test/e2e-runtime-flow.test.js`) | covered, green                                                               |
| Simulated agent through the full lifecycle (ERA 9/10)              | green; `foreignModules = 0`                                                  |
| Real-agent E2E harness (`npm run test:e2e:real-agent`)             | needs `FAIF_HOST_AGENT_COMMAND`; without it exits `REAL_AGENT_UNAVAILABLE`   |
| Real Copilot process                                               | **reached**, but stopped by the provider: `HTTP 402`, `code: quota_exceeded` |
| Full `Task → … → PASS` run with a real agent                       | **not proven**                                                               |
| Cursor (`cursor-agent`)                                            | CLI not installed, verification unavailable                                  |

In other words: the real-launch infrastructure exists and is covered by tests
against a simulator, but a successful end-to-end run with an actual external
agent has not happened yet. The blocker is external (provider quota), not a FAIF
defect. See `docs/REAL-AGENT-READINESS.md`.

## Platforms

FAIF runs on Windows, macOS and Linux, and has explicit Windows support:
`.cmd`/`ComSpec` resolution, running npm through `node <npm-cli.js>`, and
`APPDATA` handling. Every command in this document is a plain `npm run …`;
POSIX-only tools (`grep`, `awk`, `sed`) are not used by the internal scripts.

## Environment variables

FAIF needs no environment variables to run. These are the ones that change
behavior when you set them explicitly.

| Variable                     | Purpose                                                                     | Default                                   |
| ---------------------------- | --------------------------------------------------------------------------- | ----------------------------------------- |
| `FAIF_ROOT`                  | path to the framework checkout, when it is not found next to the project    | auto-detected                             |
| `FAIF_LAYER_ROOT`            | the FAIF layer root, when a project installed it outside its own folder     | the adapter directory next to the project |
| `FAIF_COPILOT_HOME`          | Copilot config directory; set it to keep the real `~/.copilot` untouched    | `~/.copilot`                              |
| `FAIF_HOST_AGENT_COMMAND`    | the host agent command to run instead of the installed agent                | unset — the installed agent               |
| `FAIF_HOST_AGENT_TIMEOUT_MS` | agent run timeout in milliseconds                                           | `1800000` (30 minutes)                    |
| `FAIF_JUDGE_MODEL`           | model for the LLM verification judge; without it the judge is deterministic | deterministic mode                        |
| `FAIF_RUNTIME_FORCE`         | `1` — overwrite an already installed runtime file during install            | the file is not overwritten               |
| `FAIF_EXPORT_TIER`           | `all` at install time — export every skill globally, not the core set       | `core`                                    |
| `OPENAI_API_KEY`             | key for the LLM judge; without it verification stays deterministic          | unset                                     |

Internal variables (`FAIF_INJECT_FAILURE`, `FAIF_FEEDBACK_DIR`, `FAIF_GAPS_FILE`)
exist for scenarios and tests and are not part of the user-facing contract.

## Quick contract for AI agents

If you are an AI agent working in a project with this framework (or in this
framework's own repository), follow this:

- [ ] Determine the task topic and pick ≤ 2 triggers from [triggers/INDEX.md](triggers/INDEX.md); load their include set.
- [ ] Never invent project facts; take them from `context/` or confirm them with a `confirmed from:` marker; unclear things — `needs human` or a question to the user.
- [ ] Work per `workflows/CONTRACT.md` (7 steps) or `skills/CONTRACT.md` (8 steps); a skill and a workflow are deltas — do not repeat the generic steps.
- [ ] Apply the `policies/behavior/*` policies: don't agree blindly, minimal complexity, verify before saying "done".
- [ ] Report per the output contract: changes · decisions · files · verification performed · remaining risks.
- [ ] In this repository, before finishing a task: `npm run manifest`, then `npm run validate`, then `npm test` — all three must pass.
- [ ] Markdown in this repo: exactly one H1, no skipped heading levels, consistent table columns, no empty links or malformed checklists.
- [ ] After adding/removing files — always run `npm run manifest`.

## Where to go next

- [README.md](README.md) — overview, "what's new", layer inventory.
- [docs/AUTHORING.md](docs/AUTHORING.md) — how to add content while keeping the gates green.
- [triggers/INDEX.md](triggers/INDEX.md) — the full trigger index.
- [CONTRIBUTING.md](CONTRIBUTING.md) — contribution rules.
- [CONTRIBUTING.md](CONTRIBUTING.md#versioning--releases) and [CHANGELOG.md](CHANGELOG.md) — versions and history.
- [docs/markdown-basics.md](docs/markdown-basics.md) and [docs/markdown-style.md](docs/markdown-style.md) — markdown conventions.
- `adapters/<agent>/README.md` — the layout for a specific agent.

## FAIF v2 routing and project intelligence

For v2 execution, inspect the project first and then route the task:

```bash
npm run repo-intel -- /path/to/project --json
npm run context:engine -- "your task" --path src/example.tsx --json
npm run route-task -- "your task" --path src/example.tsx --json
```

Use `repository-intelligence.json` as verified project facts, `route-task` for
FAIF knowledge selection, and `context-engine` for the minimal context slice.

## FAIF v2.1 routing improvements

v2.1 adds task-oriented skill groups for React/UI/SCSS, tier-aware skill
loading, budget warnings at 80%, cross-layer similarity auditing, and RU/EN
usage heading synchronization.

Useful diagnostics:

```bash
npm run layer:audit
npm run usage-sync-check
```

`core` skills are preferred for normal tasks; `extended` skills are loaded when
the task is sufficiently specific or complex. Skills without an explicit tier
remain backward-compatible as `extended`.

## Verification Engine v2

After an agent changes a real project, run the deterministic verification gate against that project:

```bash
node scripts/verification.js /path/to/project --task "Fix the login form"
node scripts/verification.js /path/to/project --json
```

The engine checks available typecheck/lint/test/build scripts, changed files and task/path evidence. `FAIL` means a deterministic quality gate failed; `WARN` means
evidence is incomplete; `PASS` means no hard failure was found. See `docs/VERIFICATION-ENGINE-V2.md`.

## v2.5 agent runtime bootstrap

Install FAIF into a supported host and create the compact native runtime bootstrap:

```bash
npm run install:agent -- cursor /path/to/project
npm run install:agent -- claude /path/to/project
npm run install:agent -- codex /path/to/project
npm run install:agent -- gemini /path/to/project
npm run install:agent -- cline /path/to/project
```

The bootstrap makes the FAIF lifecycle explicit to the host agent:

```text
Task → Route → Context → Implement → Verify → Judge/Rework → Memory
```

Existing host instruction files are not overwritten by default. Set
`FAIF_RUNTIME_FORCE=1` only when an explicit replacement is intended.

## v2.6 agent execution contract

For host-agent integrations, use the stable execution facade instead of coupling an adapter directly to individual FAIF scripts:

```bash
node scripts/agent-executor.js --input=task.json
```

The contract supports `prepare`, `verify`, `judge`, `rework`, and `run`. Execution evidence is persisted under `.faif/execution/`. The host agent owns source-code edits;
FAIF owns routing, verification, judge evidence, bounded rework orchestration, and runtime state. See `docs/AGENT-EXECUTION-V2.md`.

## v2.7 impact and risk engine

Before completion, FAIF can estimate the changed-code blast radius and classify task risk. Impact uses a bounded local import graph; risk combines task/path signals with
impact evidence.

```bash
npm run impact:json
npm run risk -- --task="Fix authentication middleware" --files="src/auth/middleware.ts" --impact=HIGH --json
```

Runtime includes impact/risk in the host handoff and scales the default verification file budget for HIGH/CRITICAL work. See `docs/IMPACT-RISK-ENGINE-V2-7.md`.

## v2.8 Convention and dependency intelligence

FAIF can inspect a real project to extract observed coding conventions and dependency/version evidence:

```bash
npm run conventions -- /path/to/project --json
npm run dependencies:intel -- /path/to/project --json
```

Runtime and Context Engine consume these reports automatically. Mined conventions are evidence with confidence, not unquestionable project rules. Dependency compatibility
signals indicate where the host agent should inspect versions and APIs before implementation.

## v2.9 constraints and self-review

The runtime converts verified repository evidence, dependency compatibility, risk and impact into bounded implementation constraints and deterministic self-review checks.
See `docs/CONSTRAINT-SELF-REVIEW-V2-9.md`.

## v2.10 decision and regression learning

Learning candidates can be generated from Verification + Self-Review evidence without silently changing project rules. Decision and constraint promotion remains
approval-gated.

```bash
npm run learning:analyze -- --task="Fix dropdown regression" --project=/path/to/project --save
npm run learning:capture -- --project=/path/to/project --approve .faif/learning/candidate.md
```

See `docs/DECISION-REGRESSION-LEARNING-V2-10.md`.

## v2.11 regression registry and decision reconciliation

The Regression Registry groups recurring findings, selects targeted validation profiles, detects conflicting decision/constraint evidence, and reconciles accepted project
decisions with ADRs only through an explicit apply action.

```bash
npm run regression -- regression:save          -- --project=/path/to/project
npm run regression -- regression:validate      -- --project=/path/to/project
npm run regression -- decision:reconcile       -- --project=/path/to/project
npm run regression -- decision:reconcile:apply -- --project=/path/to/project
```

> `regression` is a dispatcher: every `regression:*` / `decision:*` action is a
> **subcommand** of `npm run regression`, not its own script. Invoking one
> directly fails — no such script exists.

See `docs/REGRESSION-REGISTRY-DECISION-RECONCILIATION-V2-11.md`.

## v2.12 adaptive validation and evidence quality

FAIF now tracks whether targeted regression profiles correlate with caught failures and scores the quality of verification evidence. Adaptive recommendations are advisory
and never bypass required deterministic validation.

```bash
npm run validation-intel -- adaptive:record -- --project=/path/to/project --profiles=forms --outcome=CAUGHT
npm run validation-intel -- adaptive:validate -- --project=/path/to/project --profiles=forms,routing
npm run validation-intel -- adaptive:validate:check -- --project=/path/to/project
npm run evidence -- quality
```

See `docs/ADAPTIVE-VALIDATION-EVIDENCE-QUALITY-V2-12.md`.

### v2.13 Validation Policy Learning

Use `npm run validation-intel -- validation-policy:build -- --project=/path/to/project` to inspect explicit validation
policies derived from accepted decisions and recurring regressions. Use `npm run regression -- test-synthesis:build -- --project=/path/to/project`
to inspect evidence-only regression test candidates. Neither command changes source code.

## v2.14 Regression Dispatcher and validation outcome attribution

FAIF now records explicit validation outcomes against fingerprints and measures regression-test effectiveness only when test-added evidence and subsequent outcomes are
observed. No test is claimed to exist without explicit evidence.

```bash
npm run validation-intel -- attribution:build -- --project=/path/to/project
npm run validation-intel -- attribution:record -- --project=/path/to/project --fingerprint=regression:form-1 --profiles=forms --outcome=CAUGHT
npm run validation-intel -- attribution:validate -- --project=/path/to/project
npm run validation-intel -- test-effectiveness -- --project=/path/to/project
npm run validation-intel -- test-effectiveness:validate -- --project=/path/to/project
```

See `docs/VALIDATION-OUTCOME-ATTRIBUTION-TEST-EFFECTIVENESS-V2-14.md`.

## v2.15 causal evidence graph and validation portfolio

The Causal Evidence Graph connects task, change, validation, regression, test and prevention evidence. Labels describe observed or associated evidence and never prove
causality. The Validation Portfolio selects a bounded advisory set while preserving every required validation gate.

```bash
npm run validation-intel -- causal:save -- --project=/path/to/project
npm run validation-intel -- causal:validate -- --project=/path/to/project
npm run validation-intel -- portfolio:build -- --project=/path/to/project --required=typecheck,test,build
npm run validation-intel -- portfolio:validate -- --project=/path/to/project --required=typecheck,test,build
```

See `docs/CAUSAL-EVIDENCE-GRAPH-VALIDATION-PORTFOLIO-V2-15.md`.

## v2.17 experiment design and provenance reconciliation

FAIF can generate explicit control/treatment experiment designs from recurring regressions and the validation portfolio, while execution remains with the host agent. It
can also reconcile evidence source references and flag orphaned derived evidence without inventing missing provenance.

```bash
npm run experiment -- design -- --project=/path/to/project --task="Validate dropdown regression"
npm run experiment -- design:save -- --project=/path/to/project --task="Validate dropdown regression"
npm run experiment -- design:validate -- --project=/path/to/project
npm run evidence -- reconcile -- --project=/path/to/project
npm run evidence -- reconcile:validate -- --project=/path/to/project
```

## v2.18 experiment execution evidence and statistical outcomes

FAIF v2.18 records host-executed experiment observations with reproducibility evidence and computes bounded descriptive PASS/FAIL statistics. Differences are never
treated as causal effects.

```bash
npm run experiment -- execute -- --project=/path/to/project --experiment-id=e1 --task="Validate dropdown" --variant=A --outcome=PASS --run-id=run-1 --repo-state=abc123
npm run experiment -- execution:summary -- --project=/path/to/project
npm run experiment -- execution:validate -- --project=/path/to/project
npm run experiment -- stats -- --project=/path/to/project
npm run experiment -- stats:validate -- --project=/path/to/project
```

See `docs/EXPERIMENT-EXECUTION-STATISTICAL-OUTCOMES-V2-18.md`.

## v2.19 experiment reproducibility and evidence quality gates

FAIF v2.19 checks whether repeated experiment observations preserve the task, repository-state and command identity required by the replication contract. It also combines
provenance, reproducibility and sample sufficiency into an advisory evidence-quality status. No causal effect or policy promotion is inferred.

```bash
npm run experiment -- reproducibility -- --project=/path/to/project
npm run experiment -- reproducibility:validate -- --project=/path/to/project
npm run evidence -- gates -- --project=/path/to/project
npm run evidence -- gates:validate -- --project=/path/to/project
```

See `docs/EXPERIMENT-REPRODUCIBILITY-EVIDENCE-QUALITY-GATES-V2-19.md`.

## v2.20 replication scheduling and evidence lifecycle

FAIF tracks experiment evidence freshness and produces an advisory replication schedule. Lifecycle status is FRESH, STALE, EXPIRED, or ARCHIVED. Expired evidence requires
human review and FAIF never executes replications automatically.

```bash
npm run experiment -- lifecycle -- --project=/path/to/project
npm run experiment -- lifecycle:save -- --project=/path/to/project
npm run experiment -- lifecycle:validate -- --project=/path/to/project
```

## v2.21 replication queue and evidence retention

FAIF v2.21 turns the v2.20 advisory schedule into a bounded replication queue and adds an explicit retention/archival policy. Queue execution remains host-owned. Recent
evidence is protected, and archival requires explicit approval; FAIF never deletes execution evidence automatically.

```bash
npm run replication -- queue -- --project=/path/to/project
npm run replication -- queue:save -- --project=/path/to/project
npm run replication -- queue:validate -- --project=/path/to/project
npm run evidence -- retention -- --project=/path/to/project
npm run evidence -- retention:validate -- --project=/path/to/project
npm run evidence -- retention:archive:approve -- --project=/path/to/project
```

See `docs/REPLICATION-QUEUE-EVIDENCE-RETENTION-V2-21.md`.

## v2.22 replication worker contract and evidence archive index

FAIF v2.22 converts eligible replication-queue entries into a bounded host-owned worker contract and provides a read-only index of explicitly approved archived execution
evidence. The worker contract requires fresh reproducibility evidence for the new run; the archive index never mutates execution records.

```bash
npm run replication -- worker -- --project=/path/to/project
npm run replication -- worker:validate -- --project=/path/to/project
npm run evidence -- archive:index -- --project=/path/to/project
npm run evidence -- archive:index:save -- --project=/path/to/project
npm run evidence -- archive:index:validate -- --project=/path/to/project
```

See `docs/REPLICATION-WORKER-ARCHIVE-INDEX-V2-22.md`.

## v2.23 — Worker Result Reconciliation + Archive Integrity

Run worker-result reconciliation after a host agent executes a replication contract. The result must match the issued experiment/task/variant identity and provide fresh
reproducibility evidence. Reusing the baseline repository, environment, command or input fingerprint is invalid.

```bash
npm run replication -- result:record \
  --contract-id=worker-... --experiment-id=... --task="..." --variant=A --run-id=... \
  --repo-state=... --environment-id=... --command-fingerprint=... --input-fingerprint=... \
  --outcome=PASS
npm run replication -- result:reconcile
npm run replication -- result:validate
```

Archive integrity is read-only. It checks that archive-index entries point to existing execution evidence and have matching explicit archival approval.

```bash
npm run evidence -- archive:integrity
npm run evidence -- archive:integrity:validate
```

Reconciliation and integrity checks do not infer causality, modify source code, delete evidence, or promote results into project policy.

## v2.24 — Rework trigger modes and manual recovery

FAIF distinguishes three modes for restarting rework after verification fails.
The mode affects exactly one decision: **whether a dispatchable rework runs
automatically, or parks until an explicit trigger.** Acceptance, the attempt
budget, and the rule that only verification resolves an issue are
mode-independent, so no mode can weaken a safety limit.

| Mode        | First FAIL           | Second FAIL              | Agent called automatically? |
| ----------- | -------------------- | ------------------------ | --------------------------- |
| `AUTO`      | rework               | rework again, until PASS | yes                         |
| `AUTO_ONCE` | one rework           | `WAITING_FOR_REWORK`     | once only                   |
| `MANUAL`    | `WAITING_FOR_REWORK` | `WAITING_FOR_REWORK`     | never                       |

The default is `AUTO`, so behaviour is unchanged until a mode is chosen
explicitly. Precedence: **CLI `--rework-mode` → config → `AUTO`**
(`config/runtime-v2.json` → `reworkMode`, `config/verification-v2.json` →
`rework.mode`). An unrecognised mode name degrades to `MANUAL` (the strictest
one) rather than inheriting `AUTO`'s privileges.

```bash
npm run runtime -- --task="Fix login" --rework-command="..." --rework-mode=MANUAL
npm run verify:loop -- --task="Fix login" --rework-command="..." --rework-mode=AUTO_ONCE
```

`AUTO_ONCE` decides from the issue records, not from a counter kept beside them:
as soon as any active issue carries a `DISPATCHED` event (or is `IN_PROGRESS`),
the single automatic allowance is spent. A resumed run therefore cannot silently
regain it.

### WAITING_FOR_REWORK ≠ BLOCKED

These are deliberately different states:

- **`WAITING_FOR_REWORK`** — continuable, but nothing runs without an explicit
  trigger. The issues stay **active**, so there is real work to hand to an
  agent. The loop simply stops dispatching.
- **`BLOCKED`** — a safety limit forbids further automatic _or_ manual progress.
  The attempt budget is spent, so no trigger can release it.

Only a genuinely terminal run marks its issues `BLOCKED`. A parked run never
does, because that would falsely claim the work is unrecoverable.

`runtime.js` and `rework-loop.js` report `WAITING_FOR_REWORK` and exit `0`: it is
a park, not a failure, and a non-zero exit would make every caller treat it as
terminal.

### Manual recovery

The one supported way out of `WAITING_FOR_REWORK` is to re-run with
`--manual-rework`:

```bash
npm run runtime -- --project=<root> --task "<task>" --rework-command "<cmd>" --manual-rework
npm run verify:loop -- --task "<task>" --rework-command "<cmd>" --manual-rework
```

The trigger is **not** a second rework engine. It is the same `decide()` call
with one documented extra input (`manualTrigger`), reached through
`feedbackLifecycle.triggerRework()`. It therefore cannot:

- bypass verification — a trigger authorises a dispatch, not a completion. A run
  with nothing outstanding still finishes `DONE` on its own evidence;
- bypass max attempts — the budget outranks the trigger, and the refusal is
  reported (`released: false`) rather than hidden;
- resolve anything — the issues are untouched, and only a later verification run
  can move one to `RESOLVED`.

The returned decision carries `manualTrigger: true`, `released: true|false` and
`trigger: "manual_trigger"`, so any released dispatch is always attributable.

### Validation

```bash
node --test scripts/test/rework-modes.test.js
node --test scripts/test/rework-modes-parity.test.js
node --test scripts/test/feedback-lifecycle.test.js
node --test scripts/test/rework-loop-lifecycle.test.js
```

See `docs/VERIFICATION-ENGINE-V2-1.md` for the full contract.
