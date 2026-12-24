# Frontend AI Framework v1.11.0

Language: English

An **agent-agnostic engineering framework** for coding agents. It ships rules,
skills, personas, standards and verification gates as installable layers, and a
deterministic runtime that routes a task, assembles the relevant context, runs
the agent, and verifies the result.

The same layers and runtime serve Cline, GitHub Copilot, Cursor, Claude Code,
Codex and Gemini. There is no build step and the framework has no runtime
dependencies — the root `devDependencies` are only the linters that the
repository's own gates run.

- Install → Configure → Verify → Start working
- Full usage guide: [USAGE.md](USAGE.md) (RU) · [USAGE.en.md](USAGE.en.md) (EN)
- Documentation index: [docs/README.md](docs/README.md)
- Release history: [CHANGELOG.md](CHANGELOG.md) · Inventory: [MANIFEST.json](MANIFEST.json)
- AI-friendly docs: [AGENTS.md](AGENTS.md) · [llms.txt](llms.txt) · [llms-full.txt](llms-full.txt)

## What FAIF does

FAIF is two things that reinforce each other:

1. **A content library** — versioned rules, standards, skills, workflows,
   personas, triggers, commands and checklists. An agent loads only the slice a
   task needs (see _Triggers_ below), not the whole library.
2. **A runtime** — a deterministic lifecycle that turns a task into verified
   output:

```txt
Task
→ Context      assemble the project facts and the relevant layers
→ Router       match the task to a trigger, persona, rules and a skill
→ Agent        hand a grounded handoff to the installed agent
→ Verification deterministic gates + evidence
→ Rework       feed a failure back for another attempt
→ Final state  PASS / FAIL, with an event log
```

The **FAIF core** (library + runtime) is the same for every agent. What is
agent-specific is only the _installation_: where an agent looks for its
instructions, commands and skills.

## Quick start

```bash
git clone <this-repo> faif && cd faif

npm run install:global -- cline             # 1. global baseline (once)
npm run install:project -- cline --cwd=.    # 2. this project
npm run doctor                              # 3. verify the install
```

Installing needs no dependency: every script runs on plain Node.js. Install them
first (`npm ci`) only if you intend to run the repository's own lint and test
gates — see _Verify the install_ below.

Then open the project in your agent and start with a command such as
`/analyze-project` or `/clarify-task`. See _Commands_ below.

The same operations are available through the linked `faif` CLI, which keeps one
command surface across projects:

```bash
npm link                # in this repository: puts `faif` on PATH
faif install cline --global
faif install cline --cwd="/path/to/project"
faif agent use cline    # project-scoped active agent
faif agent current
```

### Global vs project

| Scope        | What it holds                                       | Typical use                      |
| ------------ | --------------------------------------------------- | -------------------------------- |
| Global       | the mandatory `core` skill tier + shared bootstrap  | one copy, shared by all projects |
| Project      | the framework layers and runtime for one repository | versioned with the project       |
| Agent-native | the instruction / command / skill files loaded      | written per agent                |

FAIF separates a **global daily-use baseline** from **project configuration**:
the global install exports only the mandatory `core` tier so an agent UI stays
navigable, and a project install adds local configuration. For Cline, native
skills are global-only, so a project install never mutates `~/.cline/skills`.

Path resolution is CLI → env var (`CLINE_HOME`, `CLAUDE_HOME`, `CURSOR_HOME`,
`CODEX_HOME`, `GEMINI_HOME`, `FAIF_COPILOT_HOME`) → platform default. Full
contract: [docs/AGENT-INSTALLATION-CONTRACT.md](docs/AGENT-INSTALLATION-CONTRACT.md).

## Supported agents

| Adapter   | Executable     | Project install lands in             | Model                              |
| --------- | -------------- | ------------------------------------ | ---------------------------------- |
| `cline`   | `cline`        | `<project>/.cline/`                  | layer copy + global-only skills    |
| `claude`  | `claude`       | `<project>/.claude/`                 | layer copy                         |
| `cursor`  | `cursor-agent` | `<project>/.cursor/`                 | layer copy                         |
| `codex`   | `codex`        | `<project>/.agents/framework/`       | layer copy                         |
| `gemini`  | `gemini`       | `<project>/.gemini/framework/`       | layer copy                         |
| `copilot` | `copilot`      | `<project>/.github/` + `~/.copilot/` | **native-config-only** (see below) |

Two things to keep straight:

- The **adapter id** is FAIF's identifier (`cursor`); the **executable** is the
  binary name (`cursor-agent`). They differ for Cursor on purpose, so a project
  only ever registers the agent id — see
  [docs/AGENT-DETECTION-READINESS.md](docs/AGENT-DETECTION-READINESS.md).
- **Copilot differs from the rest.** By its installation contract it does not
  consume FAIF layer directories; FAIF writes only the instruction and agent
  files Copilot auto-loads. See
  [docs/COPILOT-INSTALLATION.md](docs/COPILOT-INSTALLATION.md).

FAIF configures an agent; it does **not** install the agent's CLI. An agent whose
executable is missing is simply unavailable at runtime.

## Verify the install

```bash
npm run doctor            # installation stamp, drift, adapter readiness
```

`doctor` reports the installed adapter and whether it is ready. On `DRIFT
DETECTED`, re-run the install — do not hand-edit installed files.

To verify the repository itself rather than an installation, install the root
devDependencies once and run the gates:

```bash
npm ci                    # markdownlint, ESLint, Stylelint, Prettier
npm run validate          # content + structure + consistency gates
npm test                  # the full test suite
```

## Real-agent status

FAIF does **not** claim a proven full lifecycle with a real external agent.
Current, factual state:

| What                                                   | Status                                                                       |
| ------------------------------------------------------ | ---------------------------------------------------------------------------- |
| Internal end-to-end runtime tests (`npm test`)         | covered, green                                                               |
| Simulated agent through the full lifecycle (ERA 9/10)  | green; `foreignModules = 0`                                                  |
| Real-agent E2E harness (`npm run test:e2e:real-agent`) | needs `FAIF_HOST_AGENT_COMMAND`; without it exits `REAL_AGENT_UNAVAILABLE`   |
| Real Copilot process                                   | **reached**, but stopped by the provider: `HTTP 402`, `code: quota_exceeded` |
| A full `Task → … → PASS` run with a real agent         | **not proven**                                                               |
| Cursor (`cursor-agent`)                                | CLI not installed, so it could not be exercised                              |

The launch infrastructure exists and is tested against a simulator; a successful
end-to-end run against a real agent has not completed. The recorded blocker is
external (provider quota), not a FAIF defect — see
[docs/REAL-AGENT-READINESS.md](docs/REAL-AGENT-READINESS.md).

## Platforms

Windows, macOS and Linux, with explicit Windows support: `.cmd`/`ComSpec`
resolution, running npm through `node <npm-cli.js>`, and `APPDATA` handling.
Every command here is a plain `npm run …`; the internal scripts do not depend on
POSIX-only tools such as `grep`.

## Environment variables

FAIF needs none to run. The user-facing ones are documented in
[USAGE.md](USAGE.md) / [USAGE.en.md](USAGE.en.md) — notably `FAIF_ROOT`,
`FAIF_LAYER_ROOT`, `FAIF_COPILOT_HOME`, `FAIF_HOST_AGENT_COMMAND`,
`FAIF_HOST_AGENT_TIMEOUT_MS`, `FAIF_JUDGE_MODEL`, `FAIF_RUNTIME_FORCE`,
`FAIF_EXPORT_TIER` and `OPENAI_API_KEY`.

## Release history

Earlier release notes live in [CHANGELOG.md](CHANGELOG.md). Highlights:

- **v1.4** — persona-driven model (19 personas, each owning an explicit
  toolkit), AI-risk hardening, the `core`/`extended` skill tier system, the
  eval harness, and the `npm run health` repository gate.
- **v1.3** — the enriched Cline installation library backported as top-level
  layers (`checklists/`, `examples/`, `prompts/`), plus the content-honesty gate
  (`simcheck.js`).
- **v1.2** — the canonical library unpacked into top-level layers; every
  `triggers/*.yaml` include resolves literally against them.
- **v1.1** — the `policies/`, `triggers/`, `context/` and `commands/` layers
  introduced.

### Detailed install reference

The three install shapes, and the combined one:

```bash
npm run install:global  -- cline                          # global baseline only
npm run install:project -- cline --cwd="/path/to/project"  # project integration
npm run install:both    -- cline --cwd="/path/to/project"  # global + project
```

`faif install cline --global | --cwd=… | --cwd=… --both` are the CLI equivalents
(`faif` is the `bin` entry in `package.json`; `npm link` puts it on PATH).

A project install also provisions `<project>/config/agent-registry-v1.json`, so
the installed agent is registered (`faif agent list`), selectable
(`faif agent use cline`) and assessable
(`faif agent-readiness --project=. --agent cline`). An existing registry is
preserved: only a missing entry is appended, and a file that is not a registry is
reported and left untouched.

Full contract: [docs/AGENT-INSTALLATION-CONTRACT.md](docs/AGENT-INSTALLATION-CONTRACT.md)
and `config/agent-installation-v1.json`.

## P9 documentation

The architecture and release contracts are documented in:

- `docs/ARCHITECTURE-REFERENCE-P9.md` — system boundaries and execution model.
- `docs/EXTENSION-API-P9.md` — supported JavaScript extension points.
- `docs/E2E-EXAMPLE-P9.md` — complete runtime walkthrough.
- `docs/TROUBLESHOOTING-P9.md` — operational failure diagnosis.
- `docs/RELEASE-GUIDE-P9.md` — release and security checklist.
- `docs/GREENFIELD-COMPATIBLE-SET.md` — the verified technology/agent set a new
  project may rely on, and what is declared, blocked or unverified.

These documents explicitly preserve the host-owned boundary for real coding-agent execution.

## Tooling

| Command                                     | Purpose                                                        |
| ------------------------------------------- | -------------------------------------------------------------- |
| `npm run validate`                          | all 18 content + policy validators, sequential                 |
| `npm run validate:fast`                     | blocking release gate — the same 18 validators                 |
| `npm run health`                            | repo health: scripts, version + release drift, manifest sync, artifacts |
| `npm test`                                  | validator test suite                                           |
| `npm run evals:check` / `npm run evals:run` | validate eval tasks / run the reference-task harness           |
| `npm run report-gap`                        | log a framework gap discovered in real usage (`docs/gaps.md`)  |
| `npm run onboard`                           | interactive interview → fills `context/stack.md` + deep detect |
| `npm run coverage:html`                     | HTML coverage dashboard → `docs/coverage-report.html`          |
| `npm run adr "<Title>"`                     | create a numbered ADR in `docs/adr/`                           |
| `node scripts/detect-context.js [--deep]`   | auto-fill `context/stack.md` from the project's `package.json` |
| `npm run release -- --changelog <section>`  | move conventional commits into a CHANGELOG section             |
| `npm run export:cline-skills`               | convert skills to the Cline UI format (`--tier core\|all`)     |

Full command reference: [USAGE.md](USAGE.md) (RU) · [USAGE.en.md](USAGE.en.md) (EN).

## Layer inventory

| Layer       | Purpose                                               | Count     |
| ----------- | ----------------------------------------------------- | --------- |
| policies/   | always-on, non-negotiable                             | 27 files  |
| triggers/   | topic routing (paths/keywords) + INDEX                | 36 files |
| context/    | project facts (fill-in templates + sourcing)          | 15 files |
| commands/   | `/`-style task entry points                           | 23 files  |
| rules/      | coding & process rules (enriched library)             | 58 files |
| standards/  | verifiable quality standards                          | 14 files  |
| personas/   | expert-reviewer perspectives                          | 22 files |
| skills/     | focused capability guides (delta over CONTRACT)       | 335 files |
| workflows/  | repeatable processes                                  | 51 files  |
| playbooks/  | end-to-end scenario playbooks (scenario-specific)     | 31 files  |
| templates/  | scaffolding templates                                 | 43 files  |
| snippets/   | drop-in code snippets                                 | 54 files  |
| checklists/ | verification gates (coding / commit / PR / release)   | 11 files  |
| examples/   | example topic skeletons (crud fully coded)            | 46 files  |
| prompts/    | utility prompts                                       | 9 files   |
| docs/       | authoring guides + foundation docs                    | 278 files |
| adapters/   | platform bridges (cline, claude, cursor, codex, gemini, zcode) | 6 files |

> Counts are generated by `npm run manifest` (`scripts/count.js`); when they
> drift from the table above the repository is out of sync.

## Content honesty

The repository validates not just structure but content substance:

- `npm run validate` runs markdownlint (`.markdownlint.json`), ESLint, Stylelint, Prettier and four repo gates: `fmcheck`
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
- **persona-routing** — a persona owns skills + rules + standards (+ a workflow
  when a canonical process exists); policies and commands stay global.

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

`adapters/*/README.md` translate the runtime model to each layer-copying CLI
(Cline, Cursor, Codex, Claude Code, Gemini CLI) as a compact always-on file plus
on-demand loading. Copilot has no entry there by design: it is
native-config-only, so its placement is documented in
[docs/COPILOT-INSTALLATION.md](docs/COPILOT-INSTALLATION.md) instead. The
authoritative adapter table is `scripts/adapter-registry.js`.
