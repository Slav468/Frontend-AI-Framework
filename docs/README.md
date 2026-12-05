# Documentation

Entry point for `docs/`. The folder mixes two kinds of documents, and telling
them apart is the whole trick:

- **current guidance** — contracts, authoring guides, install and platform
  documentation. It describes what the repository does *now*.
- **historical snapshots** — phase reports, audits and milestone write-ups. They
  describe what was true at the commit that produced them.

When a snapshot and the code disagree, the code wins: take the command from
`package.json`, the behaviour from `scripts/`, the version from `package.json`.
`npm run health` and `npm run validate` keep the current documents honest;
snapshots are deliberately left as history rather than rewritten.

## Start here

| Document                                                         | What it answers                                            |
| ---------------------------------------------------------------- | ---------------------------------------------------------- |
| [AUTHORING.md](AUTHORING.md)                                     | how to add a skill/rule/workflow so the gates stay green   |
| [../CONTRIBUTING.md](../CONTRIBUTING.md)                         | where a change belongs, branch/commit/release rules        |
| [testing-strategy.md](testing-strategy.md)                       | the test pyramid for the validators and the runtime        |
| [FAIF-CLI.md](FAIF-CLI.md)                                       | the `faif` dispatcher and its routes                       |
| [AGENT-INSTALLATION-CONTRACT.md](AGENT-INSTALLATION-CONTRACT.md) | path resolution, global vs project install                 |
| [CONFIGURATION-LAYER.md](CONFIGURATION-LAYER.md)                 | how project configuration is resolved                      |
| [GREENFIELD-COMPATIBLE-SET.md](GREENFIELD-COMPATIBLE-SET.md)     | the declared stack baseline                                |
| [gaps.md](gaps.md)                                               | framework gaps from real usage (`npm run report-gap`)      |
| [PROJECT-MAP.md](PROJECT-MAP.md)                                 | generated project map; graph twin in PROJECT-GRAPH.json (`npm run project:graph`) |
| [ARCHITECTURE-INDEX.md](ARCHITECTURE-INDEX.md)                   | subsystem → phase-report → code map for the V2/P series |

## Contracts and architecture

| Document                                                                                                                          | Scope                               |
| --------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| [AGENT-ADAPTER-CONTRACT.md](AGENT-ADAPTER-CONTRACT.md)                                                                            | what an adapter must provide        |
| [AGENT-DETECTION-READINESS.md](AGENT-DETECTION-READINESS.md)                                                                      | adapter id vs executable, readiness |
| [AGENT-EXECUTION-V2.md](AGENT-EXECUTION-V2.md)                                                                                    | the execution layer contract        |
| [AGENT-RUNTIME-V2.md](AGENT-RUNTIME-V2.md)                                                                                        | runtime stages, recovery, locks     |
| [AGENT-ROUTING-P5.md](AGENT-ROUTING-P5.md)                                                                                        | routing contract                    |
| [ROUTING-V2.md](ROUTING-V2.md) · [ROUTING-V2-1.md](ROUTING-V2-1.md)                                                               | task → trigger → include set        |
| [ROUTER-OBSERVABILITY-D5.md](ROUTER-OBSERVABILITY-D5.md)                                                                          | why a trigger loaded or did not     |
| [CONTEXT-ENGINE-V2.md](CONTEXT-ENGINE-V2.md)                                                                                      | minimal context slice               |
| [CONTEXT-QUALITY-P2.md](CONTEXT-QUALITY-P2.md) · [CONTEXT-QUALITY-METRICS-D6.md](CONTEXT-QUALITY-METRICS-D6.md)                   | context quality and its metrics     |
| [REPOSITORY-INTELLIGENCE-V2.md](REPOSITORY-INTELLIGENCE-V2.md)                                                                    | `npm run repo-intel` facts          |
| [VERIFICATION-ENGINE-V2.md](VERIFICATION-ENGINE-V2.md) · [VERIFICATION-ENGINE-V2-1.md](VERIFICATION-ENGINE-V2-1.md)                 | deterministic verification gates    |
| [VERIFICATION-JUDGE-V2.md](VERIFICATION-JUDGE-V2.md)                                                                              | the judge provider contract         |
| [archive/EVIDENCE-SCHEMA-P6.md](archive/EVIDENCE-SCHEMA-P6.md) · [archive/EVIDENCE-EXPORT-P6.md](archive/EVIDENCE-EXPORT-P6.md) · [EVIDENCE-BUNDLE.md](EVIDENCE-BUNDLE.md) | event schema, export, bundle |
| [REPRODUCIBILITY-MANIFEST.md](REPRODUCIBILITY-MANIFEST.md)                                                                        | manifest for a reproducible run     |
| [MEMORY-V2.md](MEMORY-V2.md)                                                                                                      | the memory layer                    |
| [EXTENSION-API-P9.md](EXTENSION-API-P9.md)                                                                                        | extension points                    |
| [RUNTIME-OPTIONAL-ENTRYPOINTS.md](RUNTIME-OPTIONAL-ENTRYPOINTS.md)                                                                | optional entry points               |
| [CONFIG-VERSIONING.md](CONFIG-VERSIONING.md)                                                                                      | config v1/v2 versioning policy      |

## Platform, agents and release

| Document                                                                                                                  | Scope                                  |
| ------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| [COPILOT-INSTALLATION.md](COPILOT-INSTALLATION.md)                                                                        | Copilot's native-config-only install   |
| [LITE-HOST-INSTALL.md](LITE-HOST-INSTALL.md)                                                                              | minimal host footprint                 |
| [AGENT-HOOKS.md](AGENT-HOOKS.md)                                                                                          | wiring the pre-commit hook             |
| [REAL-AGENT-READINESS.md](REAL-AGENT-READINESS.md)                                                                        | the host-side real-agent boundary      |
| [LONG-RUNNING-RUNTIME.md](LONG-RUNNING-RUNTIME.md)                                                                        | long-running runtime harness           |
| [SECURITY-REVIEW-CHECKLIST.md](SECURITY-REVIEW-CHECKLIST.md)                                                              | what a human security reviewer checks  |
| [SECURITY-REVIEW-PREFLIGHT.md](SECURITY-REVIEW-PREFLIGHT.md)                                                              | `npm run security:review-preflight`    |
| [BENCHMARKING.md](BENCHMARKING.md) · [REAL-BASELINE-VS-FAIF-BENCHMARK.md](REAL-BASELINE-VS-FAIF-BENCHMARK.md)              | how runs are compared                  |
| [examples-benchmarks.md](examples-benchmarks.md)                                                                          | benchmark numbers for `examples/`      |

## Authoring conventions

[markdown-basics.md](markdown-basics.md) (syntax),
[markdown-style.md](markdown-style.md) (house style),
[markdown-reference.md](markdown-reference.md) (quick reference),
[knowledge-depth-metrics.md](knowledge-depth-metrics.md) (depth metric, RU),
[LANGUAGE-INDEX.md](LANGUAGE-INDEX.md) (language index, RU/EN).

## Historical snapshots

These are records, not guidance. The name tells you which is which:

| Pattern                                          | Meaning                                          |
| ------------------------------------------------ | ------------------------------------------------ |
| `<topic>-P<n>.md` (P2 … P10)                     | report for a delivery phase                      |
| `<topic>-V2-<n>.md`, `FAIF-V2-CHANGES.md`        | write-up for a v2.x milestone                    |
| `*-AUDIT*.md`, `*-REPORT.md`                     | audit or verification snapshot of one commit     |
| `IMPROVEMENT-PLAN.md`, `AUDIT-PLAN-REMAINING.md` | living plans, updated in place                   |
| `markdownlint-tech-debt-task.md`                 | a tracked tech-debt task                         |

A snapshot may mention npm scripts that no longer exist, a directory layout that
has since changed, or numbers from the release it describes. Read it as history,
and take the executable surface from `package.json`.

A document at the root of `docs/` must be either linked from this file or
named as a snapshot by one of the patterns above. `npm run health`
(`docs-index`) fails on a file that is neither — it has no path to a reader.

## Subdirectories

| Path          | Contents                                                                         |
| ------------- | -------------------------------------------------------------------------------- |
| `adr/`        | architectural decision records, indexed in [adr/README.md](adr/README.md)         |
| `archive/`    | superseded documents kept out of the way (legacy changelog, enrichment plan)      |
| `audit/`      | long-form audits ([audit/LINTERS-AUDIT.md](audit/LINTERS-AUDIT.md))               |
| `dev-notes/`  | `LESSON-*` entries — framework-development lessons                               |
| `eval-tasks/` | machine-readable eval inputs (`golden-dataset.json`, `routing-golden.json`)       |
| `evals/`      | reference tasks, results and the trend log ([evals/README.md](evals/README.md))   |
| `foundation/` | **legacy v0.1 archive** — the original `library/` layout, kept for history        |

`foundation/` is excluded from `linkcheck` on purpose: it documents a directory
layout that no longer exists. Do not treat it as current guidance.

## Adding a document

1. One responsibility per file, lowercase kebab-case name.
2. Current guidance: name it by topic. Snapshot: name it by phase or milestone so
   that it reads as history.
3. Run `npm run validate`, and `npm run validate:fast` for the release gate — the
   latter runs `linkcheck`, which fails on a broken relative link or a backticked
   `.md` path that no longer exists.
4. Added or removed files: run `npm run manifest` so `MANIFEST.json` and the
   README/USAGE inventory counts stay truthful.
