# AGENTS.md — FAIF (Frontend AI Framework)

This file is for AI coding agents (Cline, Cursor, Claude Code, Codex, Gemini,
GitHub Copilot) working on this repository. It is the single source of truth for
how to navigate, change, and validate the framework.

## What this project is

FAIF (Frontend AI Framework) v1.11.0 is an **agent-agnostic engineering
framework** for coding agents. It ships versioned rules, standards, skills,
personas, policies, triggers, commands, workflows, playbooks and a deterministic
runtime that routes a task, assembles relevant context, runs the agent and
verifies the result.

- Zero runtime dependencies (Node.js ≥22.13 only for the repo's own gates).
- Distributed as a framework repo, not a library.
- Serves Cline, GitHub Copilot, Cursor, Claude Code, Codex, Gemini and ZCode.
- Agent-specific behaviour lives in `adapters/`; shared knowledge is
  agent-agnostic.

## Repository structure (top level)

| Path | Purpose |
|------|---------|
| `rules/` | Always-on guidance and verifiable quality bars (58) |
| `standards/` | Quality bars (14) |
| `skills/` | Capability deltas over `skills/CONTRACT.md` (335) |
| `personas/` | Reviewer lenses (22) |
| `commands/` | `/`-style entry points with Done-when gates (23) |
| `triggers/` | Routing: `match` → token-budgeted `include` set (36 YAML) |
| `policies/` | Non-negotiable constraints (27) |
| `context/` | Project facts: stack, decisions, conventions, health (15) |
| `workflows/` | Canonical processes (51) |
| `playbooks/` | End-to-end scenarios (31) |
| `templates/`, `snippets/`, `checklists/`, `examples/`, `prompts/` | Scaffolding and support layers |
| `adapters/` | Platform bridges: cline, claude, cursor, codex, gemini, zcode (6) |
| `docs/` | Authoring guides, install contracts, ADRs, audits, evals (277) |
| `scripts/` | Zero-dependency validators and generators |
| `config/` | Installation and resource configuration |
| `memory/` | Project memory artifacts |
| `feedback/` | Host feedback routed to human review |
| `benchmarks/`, `tests/` | Benchmarks and tests |

Counts come from `MANIFEST.json` (regenerate with `npm run manifest`).

## Key files

| File | Purpose |
|------|---------|
| `package.json` | Single source of truth for version (v1.11.0) and all npm scripts |
| `README.md` | Project overview, quick start, layer inventory |
| `USAGE.md` / `USAGE.en.md` | Full usage guide (RU / EN) |
| `CONTRIBUTING.md` | Where a change belongs, branch/commit/release rules |
| `CHANGELOG.md` | Release history |
| `MANIFEST.json` | Layer inventory counts |
| `docs/PROJECT-GRAPH.json` + `docs/PROJECT-MAP.md` | Full content-layer graph and map (`npm run project:graph`) |
| `docs/archive/ARCHITECTURE-FULL-AUDIT.md` | Full architecture audit |
| `docs/README.md` | Documentation index (current guidance vs historical snapshots) |
| `docs/AGENT-INSTALLATION-CONTRACT.md` | Global vs project install, path resolution |
| `docs/AGENT-ADAPTER-CONTRACT.md` | What an adapter must provide |
| `context/README.md` | Context layer: one fact, one place, source in line |

## Runtime flow (v2 / v2.5)

```text
Task → Context → Router → Agent → Verification → Rework → Final state
```

1. **Context** — assemble project facts and relevant layers (never guess;
   mark `confirmed from:` / `needs human`).
2. **Router** — match task to a trigger → persona + rules + skill + workflow.
3. **Agent** — hand a grounded handoff to the installed agent.
4. **Verification** — deterministic gates + evidence.
5. **Rework** — feed a failure back for another attempt.
6. **Final state** — PASS / FAIL with an event log.

Never report `DONE` while deterministic verification is `FAIL`.

## Commands

Each `commands/*.md` lists the policies/triggers/context/skills it activates
and a "Done-when" gate. Examples:
`/analyze-project`, `/clarify-task`, `/create-component`, `/create-feature`,
`/create-page`, `/debug`, `/review-code`, `/security-audit`, `/a11y-audit`,
`/prepare-release`, `/refactor`, `/sync-context`, `/init-context`,
`/write-docs`, `/report-gap`.

## How to validate changes

```bash
# Full release gate (runs all validators)
npm run validate

# Fast gate (same validators, content-hashed cache — local iteration)
npm run validate:fast

# Tests — two sets, both required (CI runs both)
npm test                 # scripts/test/modules/
npm run test:integration # scripts/test/*.test.js (adapters, installed-host E2E, rework)

# Health check (version drift, manifest sync)
npm run health

# Lint + format
npm run lint
npm run format:check

# Cline-specific validation
npm run validate:cline
npm run doctor
```

Before touching anything under `scripts/`, run
`node scripts/stylecheck.js --fix`.

Editing the contents (not just adding/removing) of files under `scripts/`
or `docs/` invalidates two generated artifacts — resync both before
committing, then run `npm run health` (the 24 validators of
`validate`/`validate:fast` do not catch this drift, only `health` does):

```bash
npm run resync   # module-inventory --sync (docs/MODULE-AUDIT.md) + evals trend (docs/evals/TREND.md) + manifest (MANIFEST.json)
```

The trend step re-renders `docs/evals/TREND.md` and must run before `manifest`,
which hashes it. `npm run health` also fails on a hand-copied fact that went
stale — a version in a document that is not `package.json`, a layer size in
`llms*.txt` that differs from `MANIFEST.json`, an unindexed document in
`docs/` — and `scripts/shared/version-sources.js` lists the documents that
restate the version: add a file there, never edit the list in two places.

Formatting a `scripts/` file (e.g. `npm run format:fix`) counts as an
edit — resync after it too.

## How to add content

1. One responsibility per file, lowercase kebab-case name.
2. Put reusable knowledge agent-agnostic; agent-specific behaviour in
   `adapters/`.
3. Avoid duplication — extend or reference existing content.
4. Run `npm run validate` (or `validate:fast` while iterating).
5. Added or removed files: run `npm run manifest` so `MANIFEST.json` and the
   README/USAGE inventory counts stay truthful.
6. Update `CHANGELOG.md` for meaningful changes under an unreleased section.

## Git workflow

- `main` is **not** a working branch. Never commit directly to `main`.
- Cut a branch first (`feat/…`, `fix/…`, kebab-case) and merge via pull
  request.

- Activate the pre-commit hook once per clone:

```bash
git config core.hooksPath .githooks
chmod +x .githooks/pre-commit
```

## Cline-specific notes

- Adapter: `adapters/cline/README.md`
- Installed layout per project:

```text
<project>/.cline/
├── CLAUDE.md          # compact runtime model + link to this framework
└── rules/             # policies + always-on essentials
```

- Cline's native Skills directory is global-only; project skills stay as
  canonical FAIF context selected by the runtime adapter.
- Install: `npm run install:agent -- cline /path/to/project`
- Verify: `npm run doctor /path/to/project/.cline`

## LLMs

- `llms.txt` — curated, LLM-optimized documentation index.
- `llms-full.txt` — expanded index with more document references.
