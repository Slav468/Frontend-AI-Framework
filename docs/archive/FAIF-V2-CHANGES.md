# Frontend AI Framework v2 — Changes

## Overview

FAIF v2 preserves the complete v1 knowledge catalog and adds a deterministic execution layer for frontend AI agents.

The goal of v2 is not to add more instructions indiscriminately, but to make the agent select a smaller, more relevant and verifiable set of instructions for each task.

## What remains from v1

No v1 knowledge layer was intentionally removed.

Preserved:

- policies;
- triggers;
- context;
- commands;
- rules;
- standards;
- personas;
- skills;
- workflows;
- playbooks;
- templates;
- snippets;
- checklists;
- examples;
- prompts;
- adapters;
- existing validation/evaluation infrastructure.

The framework package version remains `1.4.9` for compatibility; v2 is implemented as an additive routing and memory layer rather than a destructive rewrite.

## Real-agent provider-neutral E2E

The canonical real-agent lifecycle harness is provider-neutral. `scripts/test/e2e-real-agent.js` no longer requires GitHub Copilot or discovers a provider-specific
loader.

Host integration uses:

- `FAIF_HOST_AGENT_COMMAND` — host-owned shell-free command template containing `{task}`;
- `FAIF_REAL_AGENT_ID` — isolated fixture agent id (defaults to `primary`);
- Windows Cline CLI host-command example: `cline.cmd --yolo --json -c "{project}" "{task}"`; this remains host-owned and is not hardcoded into FAIF runtime configuration.
- `FAIF_REAL_AGENT_LABEL` — human-readable label for reports.

The same lifecycle assertions can therefore be exercised by Cline CLI, Copilot CLI, or another compatible host-owned coding-agent process. Provider-specific flags remain
outside FAIF.

The harness still requires the real process boundary and verifies initial verification failure, rework, final verification acceptance, event ordering, run-id correlation,
event schema, lifecycle completion, and runtime integrity.

## 1. Deterministic task routing

Added:

```text
config/routing-v2.json
scripts/route-task.js
docs/archive/PROFILE-FRONTEND-DEVELOPER-V2.md
```

The router:

- classifies the task type;
- scores triggers using path and task evidence;
- limits candidate/loaded triggers;
- selects a primary persona;
- resolves framework versions where configured;
- selects task-specific skills;
- avoids loading playbooks by default;
- limits process-heavy workflows to relevant task types;
- deduplicates selected references;
- estimates the final context size.

Supported task categories include create, edit, debug, refactor, review, explain, test and architecture.

## 2. Context budget

v2 introduces two context limits:

```text
Preferred: 18,000 tokens
Hard:      35,000 tokens
```

The preferred budget is the normal operating target. The hard budget remains a safety ceiling.

## 3. Version-aware routing

React version selection is resolved from the project's `package.json` where configured.

Example:

```text
React 18 → frontend/react-18
React 19 → frontend/react-19
```

This prevents loading multiple incompatible version-specific rule sets at the same time.

## 4. Frontend developer execution profile

Added:

```text
docs/archive/PROFILE-FRONTEND-DEVELOPER-V2.md
```

The profile defines a compact production flow:

```text
Inspect
→ classify
→ route
→ resolve versions
→ load minimal context
→ implement
→ validate
→ review
→ report evidence
```

## 5. Project Memory v2

Added a lightweight, deterministic project-memory layer:

```text
config/memory-v2.json
scripts/memory.js
memory/
├── project/
├── decisions/
├── lessons/
└── history/
```

Memory stores project-specific state instead of duplicating the general FAIF knowledge base.

### Memory types

- project facts;
- architecture;
- conventions;
- dependencies;
- constraints;
- known issues;
- architecture decisions;
- lessons;
- task history.

### Memory metadata

Each durable record can carry:

```text
id
 type
scope
priority
confidence
status
tags
```

### Scope

```text
global
organization
project
feature
task
```

Project-specific lessons are not automatically promoted to global rules.

### Confidence

```text
low
medium
high
```

Low-confidence observations should not override explicit project constraints.

### Precedence

```text
User instruction
→ project constraints
→ accepted ADR
→ high-confidence project memory
→ project conventions
→ framework knowledge
→ agent preference
```

## 6. Memory retrieval in routing

`route-task.js` now retrieves a small ranked set of relevant memory records as part of route construction.

```text
Task
 ↓
Task classification
 ↓
Trigger routing
 ↓
Memory retrieval
 ↓
Persona + Skills
 ↓
Context budget
```

Default memory retrieval is intentionally small and deterministic.

Memory ranking considers:

- lexical relevance;
- project scope;
- confidence;
- priority.

## 7. Memory CLI

Added commands:

```bash
npm run memory:init
npm run memory:validate
npm run memory:query -- "authentication"
```

Direct equivalents:

```bash
node scripts/memory.js init
node scripts/memory.js validate
node scripts/memory.js query "authentication"
```

The memory manager supports initialization, validation and ranked retrieval without requiring a database or vector store.

## 8. Documentation

Added/updated:

```text
docs/ROUTING-V2.md
docs/MEMORY-V2.md
docs/FAIF-V2-CHANGES.md
docs/FAIF-V2-AUDIT.md
```

These documents describe the v2 routing model, memory contract and implementation rationale.

## 9. Validation

After the v2 additions:

- framework validation passes;
- existing test suite passes (`85/85` at the time of implementation);
- evaluation checks pass;
- memory validation is included as a dedicated check/CLI;
- route examples remain within the preferred context budget in tested scenarios.

## 10. Known architectural limitation

The v2 router is implemented and callable, but existing external agent adapters still contain their original v1 runtime instructions.

For a complete runtime v2, the next integration step is to make adapters explicitly invoke/use the v2 routing contract before loading domain context.

Recommended next architecture:

```text
Agent adapter
 ↓
FAIF v2 Router
 ↓
Task Model
 ↓
Repository Intelligence
 ↓
Memory
 ↓
Context Engine
 ↓
Persona / Skills / Rules
 ↓
Implementation
 ↓
Verification
 ↓
Self-review
```

## 11. Recommended next improvements

### P0

1. Integrate the router directly into agent adapters.
2. Add an explicit Task Model output.
3. Add Repository Intelligence.
4. Build a dedicated Context Engine.
5. Turn verification into a deterministic execution stage.

### P1

1. Convention Miner.
2. Risk Engine.
3. Change Impact Analysis.
4. Self-Review pass.
5. Dependency Intelligence.

### P2

1. Project Memory expansion.
2. ADR management.
3. Regression memory.
4. Learning loop.
5. Evidence-based quality scoring.

## Core v2 principle

> FAIF v2 should make the agent more precise, not merely more verbose.

The framework already has a large knowledge catalog. The next quality gains come from better routing, smaller context, project-specific memory, stronger verification and
controlled feedback loops.

## 6. Repository Intelligence v2

Added:

```text
scripts/repo-intel.js
docs/REPOSITORY-INTELLIGENCE-V2.md
```

Repository Intelligence detects verified project facts before routing, including framework/version, TypeScript, aliases, package manager, styling, state, testing,
routing, architecture signals, tooling and dependency inventory.

It can produce a machine-readable snapshot:

```text
.faif/repository-intelligence.json
```

The layer is deliberately evidence-based: unknown facts remain unknown and observations such as file naming are not promoted to absolute rules automatically.

## 7. Context Engine v2

Added:

```text
scripts/context-engine.js
docs/CONTEXT-ENGINE-V2.md
```

The Context Engine combines the task, Router output and Repository Intelligence to create a minimal, explainable context slice.

The responsibilities are separated:

```text
Repository Intelligence → what is true about the project
Router                   → what FAIF knowledge is relevant
Context Engine           → what should enter the current context
```

## 8. Adapter integration

Updated the Claude, Cline, Codex, Cursor and Gemini adapter documentation to use the v2 runtime flow:

```text
Task
→ Task Model
→ Repository Intelligence
→ Context Engine
→ Deterministic Router
→ Persona + relevant rules/skills
→ Implementation
→ Verification
→ Review
→ Memory
```

Adapters are instructed not to load the whole framework and to distinguish `candidateTriggers` from `loadedTriggers`.

## Verification Engine v2

The framework now includes a deterministic post-implementation verification layer:

- `scripts/verification.js` detects npm/pnpm/yarn/bun and common quality scripts;
- runs typecheck, lint, tests and build until the first hard failure;
- inspects staged, unstaged and untracked git changes;
- enforces a configurable changed-file limit and blocks generated/dependency paths;
- reports `PASS`, `WARN` or `FAIL` with machine-readable `--json` output;
- exposes a programmatic API through `lib.verification.run()`;
- adds negative eval scenarios EVAL-16..20;
- documents the provider-agnostic LLM Judge contract, disabled by default.

The LLM Judge is deliberately not allowed to override deterministic failures. It is a future semantic review layer, not a replacement for tests, lint, typecheck or build.

## 11. v2.5 — Agent Runtime Platform integration

v2.5 turns the v2.4 runtime contract into an installable host-agent integration.
The goal is that supported coding agents do not merely document the FAIF runtime;
they receive a compact native bootstrap that makes the runtime lifecycle explicit.

### Added

```text
scripts/adapter-runtime.js
```

This generator creates a small host-native runtime bootstrap for:

- Claude Code → `CLAUDE.md`;
- Codex → `AGENTS.md`;
- Gemini CLI → `GEMINI.md`;
- Cursor → `.cursor/rules/00-faif-runtime.mdc` with `alwaysApply: true`;
- Cline → `.cline/rules/00-faif-runtime.md`.

The bootstrap instructs the agent to follow:

```text
Task
→ Task Model
→ Repository Intelligence
→ Context Engine
→ Router
→ Persona/Skills
→ Implementation
→ Verification
→ Judge/Rework
→ Memory
```

### Installed runtime executables

The installer now copies the runtime execution subset into the adapter's runtime directory:

```text
runtime/scripts/
├── runtime.js
├── context-engine.js
├── repo-intel.js
├── route-task.js
├── verification.js
├── verification-judge.js
├── rework-loop.js
└── memory.js
```

This makes the installed adapter self-contained for the FAIF execution loop instead of
requiring a separate checkout path for every runtime command.

### Safety of host instructions

The bootstrap installer never overwrites an existing `CLAUDE.md`, `AGENTS.md`, or
`GEMINI.md` unless `FAIF_RUNTIME_FORCE=1` is explicitly supplied. Existing user-authored
host instructions therefore survive framework upgrades.

For an existing host entrypoint, the installer reports that the FAIF bootstrap must be
merged into the existing instruction file rather than silently replacing it.

### Adapter contract

Each supported adapter must treat deterministic verification as the completion gate.
An LLM Judge can request rework or accept a verified result, but cannot override a
deterministic verification failure.

### Important boundary

FAIF remains agent-agnostic. v2.5 does not directly control proprietary host UIs or
private agent execution APIs. It supplies the native instruction bootstrap and executable
runtime contract that those hosts can invoke.

## 12. Change-log maintenance contract

`docs/FAIF-V2-CHANGES.md` is the canonical migration document from the original v1 archive.
Every subsequent FAIF version must append a versioned section describing:

1. what was added;
2. what was changed;
3. what was preserved from v1;
4. compatibility/behavioral caveats;
5. validation results;
6. new runtime commands or entrypoints;
7. known limitations and the next migration boundary.

Do not rewrite historical sections to make later versions appear to have existed in v1.
This file is intentionally chronological so another AI can reconstruct the framework's
architecture and migration path from the original archive forward.

### v2.5 validation snapshot

```text
npm test              → 99/99 PASS
npm run validate      → PASS
npm run validate:fast → 10/10 PASS
EVAL                  → 20/20 PASS
```

Machine-readable implementation boundary:

```text
v1 knowledge catalog: PRESERVED
v2 routing:           ACTIVE
v2 memory:            ACTIVE
v2 repository intel:  ACTIVE
v2 context engine:    ACTIVE
v2.1 tiering/audits:  ACTIVE
v2.2 verification:    ACTIVE
v2.3 judge/rework:    ACTIVE
v2.4 runtime:         ACTIVE
v2.5 host bootstrap:  ACTIVE
```

## 13. v2.6 — Agent Execution Layer

### Added

- `scripts/agent-executor.js` as the stable machine-readable bridge between host AI agents and FAIF.
- Execution commands: `prepare`, `verify`, `judge`, `rework`, and `run`.
- `contractVersion: 1` so host adapters can depend on a stable execution protocol independently of the framework package version.
- Durable execution artifacts under `.faif/execution/`.
- `docs/AGENT-EXECUTION-V2.md` describing the protocol, ownership boundaries, artifacts and completion invariant.

### Changed

- Adapter runtime bootstrap now documents the execution contract.
- `install-agent.js` now installs `agent-executor.js` with the runtime scripts.
- Added package entrypoints: `agent:prepare`, `agent:verify`, `agent:judge`, `agent:rework`, `agent:run`.

### Preserved from v1

The entire v1 knowledge catalog remains intact. v2.6 adds an execution bridge and does not replace policies, rules, skills, personas, workflows or adapters.

### Compatibility / boundary

v2.6 does not claim direct control of proprietary host-agent APIs. The host agent still owns source-code implementation. FAIF owns routing/context evidence, deterministic
verification, judge evidence, bounded rework orchestration and execution state.

The existing `runtime.js` contract remains supported; `agent-executor.js` is a stable façade over that runtime and related verification components.

### Validation target

v2.6 must pass the existing framework validation suite plus explicit executor contract tests for all commands that do not require an external LLM provider.

### Next migration boundary

The next layer can add richer host callbacks and streaming event protocols without changing the core FAIF knowledge catalog or the v2.6 execution contract.

## 14. v2.7 — Impact + Risk Engine

### Added

- `scripts/impact.js` — bounded deterministic change-impact analysis using git changes and a local relative-import graph.
- `scripts/risk.js` — deterministic risk classification from task wording, changed paths and impact evidence.
- `config/impact-v2.json` and `config/risk-v2.json`.
- `docs/IMPACT-RISK-ENGINE-V2-7.md`.
- Explicit executor/runtime evidence for `impact` and `risk`.

### Changed

- Runtime now computes impact and risk after implementation and before verification.
- Runtime handoff includes risk, impact and required validation.
- Verification default changed-file budget scales upward for HIGH/CRITICAL risk.
- Adapter installation now copies the v2.7 impact/risk configs into the self-contained runtime config.
- `repo-intel.js` now exposes a stable `inspect(projectRoot)` API used by the execution layer.

### Preserved from v1

The complete v1 knowledge catalog remains unchanged. v2.7 adds execution intelligence around the existing policies, rules, skills, personas, workflows, playbooks,
templates, snippets and checklists.

### Compatibility / boundary

Impact analysis is intentionally static and bounded. Relative imports are resolved; aliases, dynamic imports, package consumers and runtime coupling are not guaranteed to
be discovered. Risk classification is evidence-based but does not replace human judgment for critical changes.

### Validation

- Added impact graph test.
- Added deterministic risk escalation tests.
- Added executor verification evidence test.
- `npm test` → 103/103 PASS.
- `npm run validate` → PASS (all validators).
- `npm run validate:fast -- --check` → 10/10 PASS.
- Existing 20/20 eval suite remains green.

### New commands

- `npm run impact`
- `npm run impact:json`
- `npm run risk`
- `npm run risk:json`

### Next migration boundary

The next layer should mine project conventions and dependency/version compatibility from the repository, using impact/risk evidence to decide how much analysis is
required.

## 15. v2.8 — Convention Miner + Dependency Intelligence

### Added

- `scripts/conventions.js` — deterministic, bounded project convention miner.
- `scripts/dependency-intel.js` — dependency/version and compatibility evidence engine.
- `config/conventions-v2.json`.
- `config/dependencies-v2.json`.
- `docs/CONVENTION-DEPENDENCY-INTELLIGENCE-V2-8.md`.
- Runtime/context integration for mined conventions and dependency evidence.

### Changed

- `repo-intel.js` now exposes `conventionMiner` and `dependencyIntelligence` in its repository report.
- `context-engine.js` can select mined conventions and dependency compatibility evidence as relevant context.
- Runtime handoff reports observed conventions and dependency compatibility signals.
- `agent-executor.js` keeps the existing execution contract and consumes the richer repository report.
- Adapter installation copies v2.8 scripts/configuration into the self-contained runtime.
- Added package commands: `conventions`, `conventions:json`, `dependencies:intel`, `dependencies:json`.

### Preserved from v1

The complete v1 knowledge catalog remains intact. v2.8 does not replace or duplicate policies, rules, skills, personas, workflows, playbooks, templates or checklists. The
new engines provide repository evidence around that knowledge.

### Compatibility / behavior

Convention mining is advisory evidence with explicit confidence; it does not silently convert observations into global rules. Dependency intelligence combines manifest
and lockfile evidence where supported and reports compatibility signals rather than claiming full package-manager peer resolution.

The package version remains `1.4.9` for compatibility; v2.8 is additive framework behavior.

### Validation

- Added convention-miner fixture test.
- Added npm lockfile dependency-resolution/compatibility test.
- Added repository-intelligence integration test.
- Added runtime handoff integration test.
- Target: `npm test` → 107/107 PASS.
- `npm run validate` → PASS.
- `npm run validate:fast -- --check` → PASS.
- Existing eval suite remains unchanged and must remain green.

### New runtime entrypoints

```text
npm run conventions
npm run conventions:json
npm run dependencies:intel
npm run dependencies:json
```

### Known limitations

The convention miner cannot infer undocumented intent and may produce medium/low-confidence observations in mixed-codebase repositories. pnpm/yarn/bun lockfile parsing is
intentionally conservative. Dependency intelligence is not a complete peer-dependency solver.

### Next migration boundary

v2.9 should connect convention/dependency evidence to implementation constraints and review decisions without turning statistical observations into unconditional rules.

## v2.9 Constraint Engine + Self-Review

### Added

```text
config/constraints-v2.json
config/self-review-v2.json
scripts/constraints.js
scripts/self-review.js
docs/CONSTRAINT-SELF-REVIEW-V2-9.md
```

### Changed

- Convention Miner evidence is now converted into bounded implementation constraints. High-confidence supported conventions become `REQUIRED`; medium-confidence
  observations remain `RECOMMENDED`. Statistical observations are never promoted to unconditional global rules.
- Dependency Intelligence compatibility signals now become explicit `BLOCKING` or `REVIEW` implementation constraints.
- Risk + Impact now contribute directly to implementation inspection requirements and review checks.
- Runtime handoff now contains implementation constraints and review checks.
- Runtime completion now requires deterministic Self-Review to pass in addition to Verification.
- Verification Judge receives constraint and self-review evidence when enabled.
- Installer copies v2.9 runtime scripts/configuration.

### Preserved from v1/v2

- Complete v1 knowledge catalog remains intact.
- Existing routing, memory, repository intelligence, context engine, verification, judge/rework and execution contract remain additive and backwards compatible.
- `package.json` framework version intentionally remains `1.4.9`.

### Compatibility / behavioral caveats

- Constraints are bounded and evidence-based; they do not replace explicit user instructions or accepted project decisions.
- Convention evidence is only enforceable at configured confidence/kind thresholds.
- Dependency Intelligence remains conservative and is not a complete peer-dependency solver.
- Self-Review is deterministic by default; optional LLM review remains separate and does not override deterministic failures.
- Protected/generated paths are blocking only when they appear in the implementation change set; ignored `.faif/` runtime state normally does not enter git changes.

### Validation

- Added unit/integration coverage for constraint derivation and Self-Review behavior.
- Full test, structural validation, usage sync, coverage and eval suites must pass before archiving the release.

### Runtime commands / entrypoints

```bash
npm run constraints
npm run constraints:json
npm run self-review
npm run self-review:json
npm run agent:prepare
npm run agent:verify
npm run agent:run
```

### Limitations + next migration boundary

The v2.9 layer converts evidence into explicit constraints and review gates, but it does not yet persist accepted/rejected constraints as first-class project decisions or
automatically learn from review outcomes. The next boundary is a controlled **decision/regression learning loop**: record review findings, distinguish one-off failures
from recurring project constraints, and feed accepted decisions back into Memory/ADR without silently creating global rules.

## v2.10 Decision + Regression Learning Loop

### Added

```text
config/learning-v2.json
scripts/learning-loop.js
docs/DECISION-REGRESSION-LEARNING-V2-10.md
```

### Changed

- Verification + Self-Review evidence can now be transformed into bounded learning candidates.
- Candidate types include `history`, `known-issue`, `lesson`, `decision` and `constraint`.
- Recurrence is measured against project memory before promotion decisions.
- Decisions and constraints require explicit approval; no candidate becomes a global rule automatically.
- Regression findings are represented as lessons with a recommendation to add focused regression coverage where appropriate.
- Package commands added: `learning:analyze`, `learning:capture`, `learning:validate`.

### Preserved from v1/v2

- The complete v1 knowledge catalog remains intact.
- Existing routing, memory, repository intelligence, context, constraints, impact/risk, verification, judge/rework, self-review and execution contract remain additive.
- `package.json` version remains `1.4.9` for compatibility.

### Compatibility / behavioral caveats

- Learning is observational and does not modify source code.
- A single failure is insufficient to create a project constraint or global rule.
- Decision and constraint promotion is approval-gated.
- Recurrence is evidence only; it never overrides explicit user instructions or accepted ADRs.
- Learning evidence is bounded to configured limits.

### Validation

- Added deterministic learning-loop unit coverage.
- Full structural validation, coverage, usage sync and eval suites must remain green.

### Runtime commands / entrypoints

```bash
npm run learning:analyze -- --task="..." --project=/path/to/project --save
npm run learning:capture -- --project=/path/to/project --approve candidate.md
npm run learning:validate -- --project=/path/to/project
```

### Limitations + next migration boundary

v2.10 records and classifies evidence but does not yet reconcile accepted decisions with the ADR index or automatically select regression validation profiles. v2.11
should add a formal regression registry and decision reconciliation layer.

## v2.14 Regression Dispatcher (registries + test synthesis)

### Added

```text
config/regression-registry-v2.json
config/regression-test-synthesis-v2.json
scripts/regression.js
docs/REGRESSION-REGISTRY-DECISION-RECONCILIATION-V2-11.md
docs/VALIDATION-POLICY-LEARNING-V2-13.md
```

### Changed

- `scripts/regression-registry.js` and `scripts/regression-test-synthesis.js` are absorbed into a single dispatcher `scripts/regression.js` behind 8 preserved
  subcommands.
- `regression:build`, `regression:save`, `regression:validate`, `decision:reconcile`, `decision:reconcile:apply` continue to map onto the regression-registry module.
- `test-synthesis:build`, `test-synthesis:save`, `test-synthesis:validate` continue to map onto the test-synthesis module via the same dispatcher.
- `package.json` regression surface collapses from 8 npm entries to one `"regression": "node scripts/regression.js"`.
- `scripts/install-agent.js` no longer installs `regression-test-synthesis-v2.json` into runtime bundles; config installs preserve both regression-registry and
  test-synthesis configs via the dispatcher modules.
- Runtime, experiment, validation-intel and the test suite now require `./regression` and use exported `regressionRegistry` / `regressionTestSynthesis` bindings.
- Internal test-synthesis IIFE now captures the dispatcher's regression-registry namespace by closure instead of requiring the removed `./regression-registry` file.

### Preserved from v1

- Full v1 catalog and agent-agnostic content remain preserved.
- Existing verification, routing, memory, constraints, ADR, risk and impact contracts remain authoritative.

### Compatibility / behavioral caveats

- Regression recurrence is bounded evidence, not proof of causality.
- Targeted validation profiles do not weaken the standard verification contract.
- ADR creation remains explicit and is never performed merely because a decision candidate exists.
- Conflicting decision/constraint evidence blocks reconciliation until reviewed.
- Generated ADRs retain a `source_decision` pointer so reconciliation is auditable and idempotent.
- Test-synthesis output is candidate specification only; it never creates or modifies source tests and reports `testsActuallyAdded: 0`.

### Validation

- Added deterministic dispatcher routing tests for all 8 regression/test-synthesis subcommands.
- Existing regression-registry and test-synthesis regression tests are preserved and rewired to the dispatcher exports.
- Full test, structural validation, coverage, usage sync and eval suites must pass before archiving.

### Runtime commands / entrypoints

```bash
npm run regression -- build -- --project=/path/to/project
npm run regression -- save -- --project=/path/to/project
npm run regression -- validate -- --project=/path/to/project
npm run regression -- decision:reconcile -- --project=/path/to/project
npm run regression -- decision:reconcile:apply -- --project=/path/to/project
npm run regression -- test-synthesis:build -- --project=/path/to/project
npm run regression -- test-synthesis:save -- --project=/path/to/project
npm run regression -- test-synthesis:validate -- --project=/path/to/project
```

### Limitations + next migration boundary

v2.14 consolidates two advisory modules behind one dispatcher without changing their semantics. The next boundary is continued consolidation of remaining advisory scripts
into grouped dispatchers, gated individually per group.

## v2.12 — Adaptive Validation + Evidence Quality

### Added

- `config/adaptive-validation-v2.json`
- `config/evidence-quality-v2.json`
- `scripts/adaptive-validation.js`
- `scripts/evidence-quality.js`
- `docs/ADAPTIVE-VALIDATION-EVIDENCE-QUALITY-V2-12.md`

### Changed

- Runtime records bounded adaptive validation observations after verification attempts.
- Runtime handoff/state now exposes adaptive recommendations and evidence quality.
- Agent installer copies v2.12 runtime scripts/configuration.
- Package commands expose adaptive validation and evidence quality tooling.

### Preserved from v1

- Full v1 layer catalog and semantics remain preserved.
- Existing verification, routing, memory, constraints, ADR, risk and impact contracts remain authoritative.

### Compatibility / behavioral caveats

- Adaptive recommendations are advisory and never bypass required deterministic validation.
- Evidence quality is a bounded signal, not a completion gate by itself.
- Runtime observation outcomes are intentionally conservative and do not establish causal test coverage.

### Validation

- 119/119 tests expected after v2.12 test additions.
- Full structural, reference, coverage, usage-sync, eval, and registry validation remain required before release.

### Runtime commands / entrypoints

- `npm run adaptive:validate`
- `npm run adaptive:record`
- `npm run adaptive:validate:check`
- `npm run evidence:quality`

### Limitations + next migration boundary

- The current system does not yet synthesize regression tests or learn a complete validation policy from false-positive/false-negative outcomes.
- Next boundary: Validation Policy Learning + Regression Test Synthesis Evidence.

## v2.13 — Validation Policy Learning + Regression Test Synthesis Evidence

### Added

- `config/validation-policy-learning-v2.json`.
- `config/regression-test-synthesis-v2.json`.
- `scripts/validation-policy-learning.js`.
- `scripts/regression.js` exposes `regressionTestSynthesis` for the test-synthesis subcommands.
- Explicit validation policy candidates from accepted high-confidence project decisions.
- Recurring-regression-driven validation policy candidates.
- Evidence-only `Given → When → Then` regression test specifications.
- Package commands for building, saving, and validating both outputs.

### Changed

- v2.13 extends v2.12 adaptive validation without changing deterministic verification authority.
- Runtime/host integrations may consume learned policies as advisory targeted profiles.

### Preserved from v1

- Full v1 catalog and agent-agnostic content remain preserved.
- Existing routing, memory, verification, judge/rework, risk, constraints, ADR, learning, and adaptive validation behavior remains available.

### Compatibility / behavioral caveats

- Only active high-confidence decisions contribute to decision-derived policies.
- Recurring regression evidence is required before regression-derived policies are produced.
- Learned policies cannot weaken mandatory risk/constraint validation.
- Test synthesis does not create source files and never claims tests were added.
- PASS/CAUGHT/MISSED remain observational; causal false-positive/false-negative attribution is deferred.

### Validation

- v2.13 adds focused unit tests for policy generation and synthesis evidence.
- Existing repository validators remain authoritative.

### Runtime commands / entrypoints

- `npm run validation-policy:build`
- `npm run validation-policy:save`
- `npm run validation-policy:validate`
- `npm run regression -- test-synthesis:build -- --project=/path/to/project`
- `npm run regression -- test-synthesis:save -- --project=/path/to/project`
- `npm run regression -- test-synthesis:validate -- --project=/path/to/project`

### Limitations + next migration boundary

- No automatic source-test generation.
- No causal attribution of false positives/false negatives yet.
- No automatic promotion of learned policies into global rules.
- Next boundary: Validation Outcome Attribution + Test Effectiveness.

## v2.14 — Validation Outcome Attribution + Test Effectiveness

### Added

- `config/validation-outcome-attribution-v2.json`.
- `config/test-effectiveness-v2.json`.
- `scripts/validation-outcome-attribution.js`.
- `scripts/test-effectiveness.js`.
- Explicit fingerprinted validation outcomes and observed test-added/prevention evidence.
- Bounded test effectiveness reporting.

### Changed

- Runtime records attribution after verification and exposes observed test-effectiveness evidence.

### Preserved from v1/v2

- Full v1 catalog and all prior routing, verification, risk, constraint, learning and adaptive-validation contracts remain intact.
- Deterministic validation remains authoritative.

### Compatibility / behavioral caveats

- `CAUGHT/MISSED/PASS` are observations, not causal proof.
- `PREVENTED/REOCCURRED` require explicit evidence; effectiveness is `INSUFFICIENT_EVIDENCE` below the configured observation threshold.
- Source tests are never created automatically by this layer.

### Validation

- Added deterministic attribution/effectiveness tests; full repository validation remains mandatory.

### Runtime commands / entrypoints

- `npm run attribution:build`
- `npm run attribution:record`
- `npm run attribution:validate`
- `npm run test-effectiveness`
- `npm run test-effectiveness:validate`

### Limitations + next migration boundary

v2.14 measures observed outcomes but does not build a graph across the full task-to-prevention chain or optimize validation portfolios. Next boundary: **Causal Evidence
Graph + Validation Portfolio Optimization**.

## v2.15 — Causal Evidence Graph + Validation Portfolio Optimization

### Added

- `config/causal-evidence-v2.json`.
- `config/validation-portfolio-v2.json`.
- `scripts/causal-evidence-graph.js`.
- `scripts/validation-portfolio.js`.
- Bounded graph of task/change/validation/regression/test/prevention evidence.
- Advisory validation portfolio optimizer with immutable required gates.

### Changed

- Runtime handoff/state now exposes portfolio selection, test-effectiveness summary and causal graph summary.
- Installer runtime bundle includes v2.14/v2.15 evidence and portfolio components.

### Preserved from v1/v2

- Full v1 knowledge catalog and all previous v2 layers remain additive and agent-agnostic.
- Required deterministic verification and risk/constraint gates remain authoritative.

### Compatibility / behavioral caveats

- Graph edges are evidence labels (`observed`, `associated`, `unresolved`), not causal claims.
- Portfolio optimization is bounded and advisory; it cannot remove required validation gates.
- Statistical effectiveness and adaptive recommendations require sufficient observations and do not override hard failures.

### Validation

- Added deterministic tests for graph integrity and required-gate preservation.
- Full test, structural, coverage, usage-sync, eval and registry validation remain required.

### Runtime commands / entrypoints

- `npm run causal:build`
- `npm run causal:save`
- `npm run causal:validate`
- `npm run portfolio:build`
- `npm run portfolio:validate`

### Limitations + next migration boundary

v2.15 does not infer causal effects from observational evidence and does not auto-edit validation configuration. The next boundary is **v2.16: Evidence Provenance +
Counterfactual Validation Experiments**, with explicit experiment records rather than inferred causality.

## v2.16 — Evidence Provenance + Counterfactual Validation Experiments

### Added

- `config/evidence-provenance-v2.json`.
- `config/counterfactual-validation-v2.json`.
- `scripts/evidence-provenance.js`.
- `scripts/counterfactual-validation.js`.
- Explicit provenance records for observed, associated, inferred and unresolved evidence.
- Explicit matched-variant validation experiment records with `PASS/FAIL/INCONCLUSIVE` outcomes.

### Changed

- Runtime records verification provenance and exposes provenance/experiment summaries.
- Installer runtime bundle includes v2.16 provenance and counterfactual components.

### Preserved from v1/v2

- Full v1 catalog and all prior routing, memory, verification, learning, regression, adaptive-validation, attribution, graph and portfolio layers remain additive.
- Deterministic verification, risk constraints and required validation gates remain authoritative.

### Compatibility / behavioral caveats

- Provenance records identify source and claim level; they do not make an observational claim causal.
- `inferred` evidence requires an explicit source record.
- Counterfactual experiments require explicit variants and matched task identity; observational pairs are reported as `OBSERVED_DIFFERENCE`, never as causal proof.
- Experiments never mutate source code or validation configuration automatically.

### Validation

- Added deterministic tests for provenance source requirements, experiment matching and non-causal labeling.
- Full test, structural, coverage, usage-sync, eval and registry validation remain required.

### Runtime commands / entrypoints

- `npm run provenance:record`
- `npm run provenance:validate`
- `npm run provenance:summary`
- `npm run counterfactual:record`
- `npm run counterfactual:compare`
- `npm run counterfactual:validate`

### Limitations + next migration boundary

v2.16 records provenance and supports controlled comparison records, but does not claim experimental causal identification, automatically randomize variants, or promote
findings into policy. Next boundary: **v2.17 — Experiment Design + Evidence Provenance Reconciliation**.

## v2.17 — Experiment Design + Evidence Provenance Reconciliation

### Added

- `config/experiment-design-v2.json`.
- `config/provenance-reconciliation-v2.json`.
- `scripts/experiment-design.js`.
- `scripts/provenance-reconciliation.js`.
- Explicit control/treatment experiment designs derived from recurring regressions and validation portfolios.
- Host-assigned randomization policy and matched-task/repository-state control requirements.
- Provenance reconciliation across evidence records, runtime sources and experiment sources.

### Changed

- Runtime now exposes experiment-design and provenance-reconciliation summaries in state and handoff.
- Installer runtime bundle includes the v2.17 scripts and configs.

### Preserved from v1/v2

- Full v1 catalog and all prior routing, memory, verification, learning, regression, adaptive-validation, attribution, graph, portfolio, provenance and counterfactual
  layers remain additive.
- Deterministic verification, risk constraints and required validation gates remain authoritative.

### Compatibility / behavioral caveats

- Experiment design is planning-only; FAIF does not execute, randomize or mutate source code.
- A control/treatment difference remains an observed difference; no causal effect is inferred.
- Provenance reconciliation treats missing sources as unresolved evidence and never repairs them by inference.
- Derived evidence must retain an explicit source and matching task identity where configured.

### Validation

- Added deterministic tests for experiment design contracts and orphaned provenance detection.
- Full test, structural, coverage, usage-sync, eval and registry validation remain required.

### Runtime commands / entrypoints

- `npm run experiment:design`
- `npm run experiment:save`
- `npm run experiment:validate`
- `npm run provenance:reconcile`
- `npm run provenance:reconcile:validate`

### Limitations + next migration boundary

v2.17 designs experiments and reconciles evidence provenance, but does not execute randomized experiments, estimate treatment effects, or promote experimental findings
into project policy. Next boundary: **v2.18 — Experiment Execution Evidence + Statistical Outcome Analysis**.

## v2.18 — Experiment Execution Evidence + Statistical Outcome Analysis

### Added

- `config/experiment-execution-v2.json`.
- `config/statistical-outcome-v2.json`.
- `scripts/experiment-execution.js`.
- `scripts/statistical-outcome-analysis.js`.
- Host-executed experiment evidence with task identity, variant, outcome, run ID and repository-state hash.
- Descriptive binary outcome rates and Wilson 95% confidence intervals with a minimum-observation sufficiency flag.

### Changed

- Runtime state and handoff now expose experiment execution and statistical outcome summaries.
- Installer runtime bundle includes the v2.18 execution/statistics scripts and configs.

### Preserved from v1/v2

- Full v1 catalog and all prior routing, memory, verification, learning, regression, adaptive-validation, attribution, graph, portfolio, provenance, counterfactual,
  experiment-design and reconciliation layers remain additive.
- Deterministic verification, risk constraints and required validation gates remain authoritative.

### Compatibility / behavioral caveats

- FAIF records execution evidence but does not execute experiments or randomize variants.
- Statistics are descriptive only; a difference in PASS rates is never labeled a causal effect.
- `INCONCLUSIVE` outcomes remain visible but are excluded from the binary success-rate denominator.
- Small samples are explicitly marked insufficient.

### Validation

- Added deterministic tests for required execution evidence, Wilson interval analysis, sufficiency and inconclusive outcomes.
- Full test, structural, coverage, usage-sync, eval and registry validation remain required.

### Runtime commands / entrypoints

- `npm run experiment:execute`
- `npm run experiment:execution:summary`
- `npm run experiment:execution:validate`
- `npm run stats:outcomes`
- `npm run stats:outcomes:validate`

### Limitations + next migration boundary

v2.18 provides reproducible execution records and bounded descriptive statistics, but does not perform causal identification, automated randomized execution, or policy
promotion. Next boundary: **v2.19 — Experiment Reproducibility + Evidence Quality Gates**.

## v2.19 — Experiment Reproducibility + Evidence Quality Gates

### Added

- `config/reproducibility-v2.json`.
- `config/evidence-quality-gates-v2.json`.
- `scripts/experiment-reproducibility.js`.
- `scripts/evidence-quality-gates.js`.
- Replication identity checks using task, repository-state and command fingerprints.
- Advisory evidence-quality gates combining provenance, reproducibility, unresolved evidence and sample sufficiency.

### Changed

- Runtime state and handoff now expose experiment reproducibility and evidence-quality gate summaries.
- Installer runtime bundle includes the v2.19 reproducibility and quality-gate components.

### Preserved from v1/v2

- Full v1 catalog and all prior routing, memory, verification, learning, regression, adaptive-validation, attribution, graph, portfolio, provenance, counterfactual,
  experiment-design, reconciliation, execution and statistical layers remain additive.
- Deterministic verification, risk constraints and required validation gates remain authoritative.

### Compatibility / behavioral caveats

- Reproducibility mismatches are reported explicitly; evidence is never silently normalized.
- Environment identity, matching repository state and command fingerprints establish reproducibility evidence only, not causal effects.
- Evidence-quality gates are advisory and cannot remove mandatory validation or promote project policy.
- Small samples and inconclusive outcomes remain explicitly qualified.

### Validation

- Added deterministic tests for replication identity, repository-state drift and advisory evidence-quality gates.
- Full test, structural, coverage, usage-sync, eval and registry validation remain required.

### Runtime commands / entrypoints

- `npm run experiment:reproducibility`
- `npm run experiment:reproducibility:validate`
- `npm run evidence:gates`
- `npm run evidence:gates:validate`

### Limitations + next migration boundary

v2.19 checks reproducibility evidence and applies bounded quality gates, but does not automatically schedule or execute replications, infer causal effects, or promote
experimental findings into policy. Next boundary: **v2.20 — Replication Scheduling + Evidence Lifecycle Management**.

## v2.20 — Replication Scheduling + Evidence Lifecycle Management

### Added

- `config/experiment-lifecycle-v2.json`.
- `scripts/experiment-lifecycle.js`.
- Evidence lifecycle states `FRESH`, `STALE`, `EXPIRED`, `ARCHIVED`, `UNKNOWN`.
- Advisory replication schedule states `DUE`, `NOT_DUE`, `BLOCKED`.
- Bounded freshness, staleness and expiration thresholds.

### Changed

- Experiment execution evidence now requires environment, command and input fingerprints so v2.19 reproducibility checks have explicit source fields.
- Installer runtime bundle includes lifecycle script and configuration.
- Usage documentation exposes lifecycle and scheduling commands.

### Preserved from v1/v2

- All prior routing, memory, verification, learning, regression, evidence, experiment, provenance, reproducibility and statistical layers remain additive.
- Required deterministic validation remains authoritative.
- Host agents retain ownership of source edits and experiment execution.

### Compatibility / behavioral caveats

- Scheduling is advisory only; FAIF does not execute replications.
- Expired evidence is blocked from automatic scheduling and requires human review.
- Lifecycle age is not a causal signal.
- ARCHIVED is a reserved explicit state; v2.20 does not silently archive evidence.

### Validation

- Added deterministic lifecycle status and schedule validation.
- Revalidated experiment execution schema compatibility and v2.19 reproducibility requirements.

### Runtime commands / entrypoints

- `npm run experiment:lifecycle`
- `npm run experiment:lifecycle:save`
- `npm run experiment:lifecycle:validate`

### Limitations + next migration boundary

v2.20 tracks evidence freshness and produces an advisory replication schedule, but does not execute replications, randomize experiments, archive evidence automatically,
or promote findings into policy. Next boundary: **v2.21 — Replication Queue + Evidence Retention/Archival Policy**.

## v2.21 — Replication Queue + Evidence Retention/Archival Policy

### Added

- `config/replication-queue-v2.json`.
- `config/evidence-retention-v2.json`.
- `scripts/replication-queue.js`.
- `scripts/evidence-retention.js`.
- A bounded replication queue with deterministic priority ordering and explicit `DUE`, `BLOCKED` and `NOT_DUE` visibility.
- Evidence-retention classification with recent-record protection and approval-gated archival recommendations.

### Changed

- Runtime state and handoff now expose replication queue eligibility/blocked counts and retention archive recommendations.
- Installer runtime bundle includes the v2.21 queue/retention scripts and configurations.
- Retention archival records an explicit approval event and never deletes or rewrites execution evidence.

### Preserved from v1/v2

- Full v1 catalog and all prior routing, memory, verification, learning, regression, evidence, experiment, provenance, reproducibility, lifecycle and statistical layers
  remain additive.
- Deterministic verification, risk constraints and required validation gates remain authoritative.
- Host agents retain ownership of source edits and experiment execution.

### Compatibility / behavioral caveats

- Queue generation is advisory and never executes replication work.
- `BLOCKED` evidence requires human review and is not eligible for automatic host execution.
- Recent evidence is protected from archival recommendations according to configured retention bounds.
- Archival mutation requires explicit approval; v2.21 does not silently delete evidence.
- Retention state and queue priority are operational metadata, not causal evidence.

### Validation

- Added deterministic tests for queue bounds/eligibility, recent-evidence protection, approval-gated archival and immutable execution evidence.
- Full test, structural, coverage, usage-sync, eval and registry validation remain required.

### Runtime commands / entrypoints

- `npm run replication:queue`
- `npm run replication:queue:save`
- `npm run replication:queue:validate`
- `npm run evidence:retention`
- `npm run evidence:retention:save`
- `npm run evidence:retention:validate`
- `npm run evidence:retention:archive`
- `npm run evidence:retention:archive:approve`

### Limitations + next migration boundary

v2.21 creates an operational queue and explicit retention policy, but does not execute queued replications, delete evidence automatically, infer causal effects, or
promote experimental findings into project policy. Next boundary: **v2.22 — Replication Worker Contract + Evidence Archive Index**.

## v2.22 — Replication Worker Contract + Evidence Archive Index

### Added

- `config/replication-worker-v2.json`.
- `config/evidence-archive-index-v2.json`.
- `scripts/replication-worker.js`.
- `scripts/evidence-archive-index.js`.
- A bounded, machine-readable replication-worker handoff contract derived from eligible v2.21 queue items and latest execution evidence.
- A read-only archive index derived only from explicit v2.21 `ARCHIVE_APPROVAL` events.

### Changed

- Runtime state and handoff now expose the worker contract and archive-index summary.
- Installer runtime bundle includes the v2.22 worker/index scripts and configurations.
- Package scripts expose worker validation and archive-index build/save/validation commands.

### Preserved from v1/v2

- Full v1 catalog and all prior routing, memory, verification, learning, regression, evidence, experiment, provenance, reproducibility, lifecycle, queue, retention and
  statistical layers remain additive.
- Deterministic verification and required validation gates remain authoritative.
- Host agents retain ownership of source edits and experiment execution.

### Compatibility / behavioral caveats

- The worker contract is a handoff protocol, not an autonomous worker or process executor.
- New replication observations must supply fresh reproducibility evidence; baseline fingerprints are references only.
- Archive index mutation is `INDEX_ONLY`; it never deletes or rewrites execution evidence.
- Orphan archival references fail validation rather than being silently repaired.
- Contract, archive state and queue metadata are operational evidence, not causal proof.

### Validation

- Added worker-contract bounds/policy/reproducibility-requirement tests.
- Added archive-index approval/reference/orphan tests.
- Full test, structural, coverage, usage-sync, eval and registry validation remain required.

### Runtime commands / entrypoints

- `npm run replication:worker`
- `npm run replication:worker:validate`
- `npm run evidence:archive:index`
- `npm run evidence:archive:index:save`
- `npm run evidence:archive:index:validate`

### Limitations + next migration boundary

v2.22 defines the host-facing replication handoff and a stable archive index, but does not execute workers, schedule external infrastructure, delete evidence, infer
causality, or promote findings into policy. Next boundary: **v2.23 — Worker Result Reconciliation + Archive Integrity Checks**.

## v2.23 — Worker Result Reconciliation + Archive Integrity Checks

### Added

- `config/worker-result-reconciliation-v2.json`.
- `config/archive-integrity-v2.json`.
- `scripts/worker-result-reconciliation.js`.
- `scripts/archive-integrity.js`.
- Host-result reconciliation against issued worker contracts, including task/variant identity and refreshed reproducibility fingerprints.
- Archive integrity checks for execution references, explicit archival approvals, duplicate/conflicting index entries and causal-claim policy.

### Changed

- Runtime state and handoff now expose worker-result reconciliation and archive-integrity summaries.
- Installer runtime bundle includes the v2.23 reconciliation/integrity scripts and configurations.
- Package scripts expose record/reconcile/validate and archive-integrity validation commands.

### Preserved from v1/v2

- Full v1 catalog and all prior routing, memory, verification, learning, regression, evidence, experiment, provenance, reproducibility, lifecycle, queue, retention,
  worker and archive-index layers remain additive.
- Deterministic verification and required validation gates remain authoritative.
- Host agents retain ownership of source edits and experiment execution.

### Compatibility / behavioral caveats

- Worker-result reconciliation verifies consistency and fresh fingerprints; it does not accept causal conclusions or promote results into policy.
- Reusing baseline repository/environment/command/input fingerprints is treated as invalid replication evidence.
- Archive integrity is read-only and fails on orphan or unapproved references; it never repairs or deletes evidence.
- A reconciled result is evidence of a matched worker contract, not proof that the treatment caused an outcome.

### Validation

- Added deterministic tests for fresh worker evidence, baseline-fingerprint reuse rejection and archive approval/reference integrity.
- Full test, structural, coverage, usage-sync, eval and registry validation remain required.

### Runtime commands / entrypoints

- `npm run replication:result`
- `npm run replication:result:record`
- `npm run replication:result:reconcile`
- `npm run replication:result:validate`
- `npm run evidence:archive:integrity`
- `npm run evidence:archive:integrity:validate`

### Limitations + next migration boundary

v2.23 reconciles host-worker results and verifies archive-index integrity, but does not execute workers, alter source code, delete evidence, infer causality or promote
findings into policy. Next boundary: **v2.24 — Replication Outcome Promotion Gates + Evidence Lineage Closure**.

## 9. Architecture & Runtime Audit v3

Added:

```text
docs/ARCHITECTURE-AUDIT-V3.md
```

The audit classifies the framework into core runtime, advisory/project-intelligence,
and evaluation/research planes. It confirms that the current automated safety net is
healthy (`159/159` tests, validation and coverage gates passing) and does not justify
a mass rewrite or deletion of the advisory modules.

The main architectural recommendation is to shift the next phase from capability
expansion to empirical validation: finish executable examples, add repeatable
end-to-end scenarios, compare baseline-agent and FAIF-assisted outcomes, and then
introduce explicit `minimal` / `standard` / `research` runtime modes if measurements
show that the extended advisory/evaluation chain is unnecessary for ordinary tasks.

The audit also records a documentation drift issue: `package.json` declares Node
`>=22.13.0`, while older context documentation still references Node 18.
`package.json` remains the authoritative runtime requirement.

## D2 — executable example scenarios

Added an executable scenario layer for the coded examples. `examples/scenarios/README.md` documents five fixed flows: CRUD list/create and invalid submission, plus
authentication login, concurrent-401 single-flight refresh, and forbidden-state handling. Scenario tests live next to the example tests so they run under the existing
example CI gate. This changes the evidence model from isolated component assertions toward user-flow verification without adding a new runtime subsystem. During scenario
implementation, CRUD-01 exposed a real contract/UI drift: `createPostInput` requires `authorId` while `PostForm` omitted the field; the example now renders the required
author field.

## D3 — Runtime benchmark harness

- Added `scripts/benchmark.js` for isolated baseline-vs-FAIF measurements.
- Added `benchmarks/tasks.json` with five reproducible CRUD/authentication tasks.
- Added `docs/BENCHMARKING.md` describing the measurement contract and raw metrics.
- Added `npm run benchmark` for benchmark planning.
- Benchmark execution requires explicit baseline/FAIF agent commands; the framework does not fabricate agent results.

### P1 benchmark status

The benchmark infrastructure is complete, but measured baseline-vs-FAIF results are intentionally not included: an external coding-agent command must execute each task in
both isolated variants. This keeps the evidence layer honest and reproducible.

## P1.2 — repeated benchmark matrix

Added `scripts/benchmark-matrix.js` and `benchmarks/agents.example.json` to make
real baseline-vs-FAIF execution reproducible across multiple repetitions. The
matrix isolates every task/variant/repetition, retains raw command output and
summarizes independently observable metrics. It does not declare a winner or
invent measurements. Actual execution remains an external coding-agent step.

## Agent Global + Project Installation Contract

Added `config/agent-installation-v1.json` and `scripts/agent-installation.js` to
make installation scope explicit.

The contract distinguishes:

- **Global** — mandatory daily-use baseline, including only `core` skills.
- **Project** — project-specific native integration and configuration; it does
  not require copying the global core set.
- **Project-agent** — agent-specific project overrides under `.faif/config/agents/`.
- **Task** — in-memory runtime overrides.

`scripts/install-agent.js` now supports `--scope=global|project|both` and
`--both`. Global installs use the contract's core skill tier. A Cline project
install no longer mutates the global `~/.cline/skills` directory; this avoids
leaking project-specific skills between projects. Cline's native Skills remain
global-only while project-specific selection remains in FAIF's canonical
configuration/context layer.

New regression coverage is in `scripts/test/agent-installation.test.js`.
