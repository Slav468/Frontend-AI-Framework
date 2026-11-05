# FAIF Full Architecture Audit

> **Status: HISTORICAL SNAPSHOT** — describes state at commit `f505126` (branch `main`), audit date 2026-09-28. Working tree was dirty at audit time. For current guidance see the code and `docs/README.md`.

Audit date: 2026-09-28
Commit: `f505126` (`fix(copilot): align installation with the real Copilot contract`)
Branch: `main`
Working tree: **dirty** — 7 modified files, 1 untracked file (carried over from a prior, in-progress provider-refusal classifier fix; see В§31.1).

This document is a **read-only architectural audit**. No production file, test, configuration, or existing document was modified to produce it.
The only new file is this report.

Severity model: `CRITICAL`, `HIGH`, `MEDIUM`, `LOW`, `INFO`.

---

## 1. Executive Summary

FAIF (Frontend AI Framework) is a **zero-dependency Node.js framework** that exports engineering rules, skills, personas, policies, and a deterministic runtime pipeline
so that coding agents (Cline, Copilot, Cursor, Claude, Codex, Gemini) produce project-grounded, verified output. It is distributed as a framework repo, not a library.

**Baseline health (all re-run during this audit, read-only):**

| Check                                         | Result                                                                                                                                                                                                                                                             |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm test`                                    | **236 pass / 0 fail / 0 skipped** (~320 s)                                                                                                                                                                                                                         |
| `npm run validate`                            | **exit 0** — mdcheck, fmcheck, refscheck, yamlcheck, simcheck, linkcheck, stylecheck (169 files, OK), coverage --check, count --check (README/MANIFEST in sync), usage-sync-check, evals-check, evals-staleness, regression validate, dependency-guardrail (CLEAN) |
| `npm run lint`                                | **not defined** (framework, not an app)                                                                                                                                                                                                                            |
| `npm run typecheck`                           | **not defined**                                                                                                                                                                                                                                                    |
| `npm run build`                               | **not defined** (no compile step; root `runtime/` and `adapters/` are doc-layer only)                                                                                                                                                                              |
| `npm run stylecheck`                          | covered by `validate` — **OK**                                                                                                                                                                                                                                     |
| Circular dependencies                         | **0**                                                                                                                                                                                                                                                              |
| Production `dependencies` / `devDependencies` | **none** (fully zero-dep)                                                                                                                                                                                                                                          |

**Architecturally, FAIF is in a stronger state than a typical 1000-file governance framework.** The generic runtime is genuinely agent-agnostic: provider literals appear
almost exclusively inside provider-specific adapter/detector/readiness/installer modules and a shared path table — not in the generic core. The event schema is complete
(all 15 emitted event types are declared). The runtime payload closure is exact (62 scripts after the adapter registry landed, 42 configs, 0 missing).

**The dominant findings are architectural-duplication and hygiene, not breakage:**

1. Adapter identity (names, roots, env vars) is declared in **at least four independent places** — a structural change to add an agent touches all of them, which is the
   single largest drift risk in the system (FAIF-ARCH-001, HIGH).
2. `agent-fallback.js` executed a host command via `spawn(..., { shell: true })` with `{task}`/`{handoff}` interpolated — a **command-injection surface** that contradicts
   the framework's own shell-free security contract (FAIF-SEC-001, HIGH) — **resolved in 1.5.2**; the text below records the audit-time state).
3. A Cline install mapping points at a **non-existent directory** `prompts/commands` (FAIF-CFG-001, MEDIUM).
4. Legacy `prompts/` duplicates the canonical `commands/` layer; two prompt files are fully orphaned (FAIF-DEAD-001, LOW) **DEFERRED** — the layer is documented and
   counted, so removing files is a content decision, not dead-code cleanup.
5. `cleanup-standards.js` was a completed one-off migration helper with no callers (FAIF-DEAD-002, LOW) **RESOLVED** — removed after proving zero references.
6. An untracked artifact `tmp-diag2.js` (actually an empty directory) sits in the repo root (FAIF-GIT-001, LOW) **DEFERRED** — git cannot track an empty directory, so
   there is nothing to ignore and nothing to commit; removal needs provenance.
7. `adapters/copilot/` does not exist even though Copilot is a first-class, fully-tested adapter everywhere else (FAIF-ARCH-003, LOW).

No CRITICAL findings. The framework is functional, tested, and internally consistent; the issues are maintainability, one real security surface, and repository hygiene.

---

## 2. Repository Inventory

Total tracked files: **1004** (~3.3 MB on disk; git pack 1.86 MiB). One untracked file (`scripts/test/e2e-real-agent.test.js`) exists in the working tree.

### By top-level bucket

| Bucket                           | Files | Size   | Role                                      |
| -------------------------------- | ----- | ------ | ----------------------------------------- |
| `skills/`                        | 163   | 335 KB | Agent-invocable skill layer               |
| `docs/`                          | 158   | 564 KB | Documentation                             |
| `scripts/`                       | 142   | 853 KB | All executable logic (production)         |
| root (`*.md`, `package.json`, …) | 78    | 288 KB | Package metadata + top-level docs         |
| `rules/`                         | 56    | 82 KB  | Persistent engineering rules              |
| `config/`                        | 52    | 35 KB  | Machine config (`*.config.json`, schemas) |
| `workflows/`                     | 50    | 52 KB  | Workflow definitions                      |
| `templates/`                     | 43    | 29 KB  | Doc/scaffold templates                    |
| `examples/`                      | 42    | 160 KB | Example consumer projects                 |
| `playbooks/`                     | 31    | 32 KB  | Operational playbooks                     |
| `scripts/test/`                  | 26    | 553 KB | Test suite + harness                      |
| `policies/`                      | 23    | 39 KB  | Policy layer                              |
| `triggers/`                      | 23    | 18 KB  | Router trigger index                      |
| `commands/`                      | 21    | 30 KB  | Canonical slash commands                  |
| `benchmarks/`                    | 20    | 28 KB  | Benchmark harness + fixture               |
| `personas/`                      | 19    | 55 KB  | Agent personas                            |
| `standards/`                     | 14    | 25 KB  | Domain standards                          |
| `context/`                       | 13    | 22 KB  | Context definitions                       |
| `checklists/`                    | 11    | 14 KB  | Review checklists                         |
| `memory/`                        | 9     | 2 KB   | Memory records                            |
| `prompts/`                       | 9     | 3 KB   | **Legacy** prompt layer (see В§20)        |
| `profiles/`                      | 1     | 2 KB   | Runtime profile                           |

The top-level doc-layer dirs `runtime/`, `adapters/`, `snippets/` are all tracked (60 files total; mostly `.ts`/`.tsx` snippets that are documentation examples, not compiled).

### Largest files

| File                                             | Size   |
| ------------------------------------------------ | ------ |
| `scripts/test/run-tests.js`                      | 186 KB |
| `CHANGELOG.md`                                   | 114 KB |
| `examples/package-lock.json`                     | 83 KB  |
| `USAGE.md`                                       | 57 KB  |
| `docs/FAIF-V2-CHANGES.md`                        | 56 KB  |
| `USAGE.en.md`                                    | 45 KB  |
| `docs/VERSION-RESOLUTION-AUDIT.md`               | 43 KB  |
| `scripts/test/agent-detection-readiness.test.js` | 41 KB  |
| `scripts/test/copilot-installation.test.js`      | 38 KB  |
| `scripts/runtime.js`                             | 37 KB  |
| `scripts/test/e2e-real-agent.js`                 | 26 KB  |
| `scripts/evidence.js`                            | 25 KB  |
| `scripts/route-task.js`                          | 25 KB  |
| `scripts/test/e2e-runtime-flow.test.js`          | 25 KB  |
| `scripts/install-agent.js`                       | 24 KB  |

### By extension

| Ext     | Count |
| ------- | ----- |
| `.md`   | 637   |
| `.js`   | 178   |
| `.json` | 74    |
| `.ts`   | 48    |
| `.tsx`  | 32    |
| `.yaml` | 22    |
| (none)  | 5     |
| `.scss` | 5     |
| `.yml`  | 3     |

---

## 3. File Responsibility Matrix

Production executable logic lives entirely in `scripts/*.js` (142 files). `scripts/test/*` (26) is test/harness. The remaining ~836 files are data/doc layers consumed by
scripts, not imported.

| File / Group                                                                                                                                | Responsibility                                                 | Layer         | Used by                                             | Tests                                    | Status             | Notes                                          |
| ------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- | ------------- | --------------------------------------------------- | ---------------------------------------- | ------------------ | ---------------------------------------------- |
| `scripts/runtime.js`                                                                                                                        | Orchestrator: taskв†’contextв†’routeв†’agentв†’verifyв†’rework | Runtime       | `runtime` npm script, `agent-executor`              | e2e-runtime-flow, run-tests              | ACTIVE             | 37 KB monolith                                 |
| `scripts/context-engine.js`                                                                                                                 | Assembles project context from layers                          | Context       | runtime, route-task                                 | run-tests                                | ACTIVE             |                                                |
| `scripts/route-task.js`                                                                                                                     | Deterministic taskв†’route selection                           | Router        | runtime, `route-task` script                        | run-tests                                | ACTIVE             |                                                |
| `scripts/agent-selection.js`                                                                                                                | Capabilityв†’agent selection                                   | Agent         | runtime                                             | agent-contract, run-tests                | ACTIVE             |                                                |
| `agent-registry.js`, `agent-adapter-registry.js`, `agent-detector-registry.js`, `agent-readiness-registry.js`, `config-adapter-registry.js` | Per-concern provider registries                                | Agent         | adapters/detectors/readiness                        | agent-contract                           | ACTIVE             | See FAIF-ARCH-001                              |
| `scripts/agent-adapter-{cline,copilot,cursor,claude,codex,gemini}.js`                                                                       | Provider adapters                                              | Adapter       | registries, runtime                                 | agent-adapter-contract                   | ACTIVE             | provider-specific by design                    |
| `scripts/agent-detector-*.js`                                                                                                               | Provider detection (fs-only)                                   | Detection     | agent-detection                                     | agent-detection-readiness                | ACTIVE             | shell-free by contract                         |
| `scripts/agent-readiness-provider-*.js`                                                                                                     | Provider readiness                                             | Readiness     | agent-readiness                                     | agent-detection-readiness                | ACTIVE             |                                                |
| `scripts/agent-paths.js`                                                                                                                    | **Source of truth**: AGENTS table, home/root resolution        | Agent         | install-agent, copilot-install, doctor, adapters    | copilot-installation, framework-location | ACTIVE             | duplicated elsewhere (FAIF-ARCH-001)           |
| `scripts/adapter-runtime.js`                                                                                                                | Runtime bootstrap + DEFAULT_ROOTS/SPECS/LABELS                 | Agent         | install-agent                                       | run-tests                                | ACTIVE             | duplicates path data (FAIF-ARCH-001)           |
| `scripts/agent-install-copilot.js`                                                                                                          | Copilot native install (stamp, markers)                        | Installation  | install-agent, doctor                               | copilot-installation                     | ACTIVE             | provider-specific                              |
| `scripts/config-adapter-copilot.js`                                                                                                         | Copilot config-adapter                                         | Config        | config-adapter-registry                             | copilot-installation                     | ACTIVE             | provider-specific                              |
| `scripts/install-agent.js`                                                                                                                  | Installer entry                                                | Installation  | `install:agent` etc.                                | agent-installation                       | ACTIVE             | stale Cline mapping (FAIF-CFG-001)             |
| `scripts/doctor.js`                                                                                                                         | Readiness/diagnostics                                          | Detection     | `doctor` script, `commands/doctor.md`               | copilot-installation                     | ACTIVE             | ADAPTER_ROOTS duplicate (FAIF-ARCH-001)        |
| `scripts/agent-preflight.js`                                                                                                                | Executable preflight                                           | Detection     | runtime                                             | run-tests                                | ACTIVE             |                                                |
| `scripts/host-agent-adapter.js`                                                                                                             | Provider-neutral process-command adapter                       | Agent         | agent-executor, e2e                                 | lite-host, run-tests                     | ACTIVE             |                                                |
| `scripts/agent-executor.js`                                                                                                                 | Execution contract bridge (prepare/run/verify)                 | Agent         | `agent:*` scripts                                   | run-tests                                | ACTIVE             |                                                |
| `scripts/verification.js`, `verification-judge.js`                                                                                          | Deterministic verification + judge                             | Verification  | `verify*` scripts, runtime                          | run-tests                                | ACTIVE             |                                                |
| `scripts/rework-loop.js`                                                                                                                    | Rework loop                                                    | Rework        | `verify:loop`                                       | run-tests                                | ACTIVE             |                                                |
| `scripts/evidence.js`                                                                                                                       | Evidence/event ledger                                          | Observability | runtime                                             | evidence-cohort, run-tests               | ACTIVE             |                                                |
| `scripts/secure-command.js`                                                                                                                 | Shell-free arg validation + ComSpec hop                        | Security      | package-manager, agent paths                        | windows-bare-command                     | ACTIVE             | documented `shell:true` avoidance              |
| `scripts/agent-fallback.js`                                                                                                                 | Deterministic fallback selector + exec                         | Agent         | runtime fallback                                    | (indirect)                               | **PARTIALLY_USED** | shell-free since 1.5.2 (FAIF-SEC-001 fixed)    |
| `scripts/test/e2e-real-agent.js`                                                                                                            | Real-agent E2E harness                                         | Test          | `test:e2e:real-agent`                               | e2e-real-agent.test                      | TEST_ONLY          | ADAPTER_SPECS duplicate                        |
| `scripts/test/run-tests.js`                                                                                                                 | Test orchestrator (186 KB)                                     | Test          | `npm test`                                          | self                                     | TEST_ONLY          |                                                |
| `prompts/*.md` (9)                                                                                                                          | Legacy prompt layer                                            | Commands      | — (install maps to non-existent `prompts/commands`) | mdcheck                                  | **LEGACY / DEAD**  | superseded by `commands/`                      |
| `cleanup-standards.js`                                                                                                                      | One-off migration helper                                       | Tooling       | —                                                   | —                                        | **REMOVED**        | deleted in 1.5.3; 0 references (FAIF-DEAD-002) |
| `scripts/experiment.js`, `benchmark*.js`, `run-evals.js`                                                                                    | Research/eval tooling                                          | Experimental  | `experiment`, `benchmark*` scripts                  | benchmark-harness                        | EXPERIMENTAL       | `experiment.js` in runtime payload             |
| `snippets/`, `adapters/`, `runtime/` (root)                                                                                                 | Documentation example code / README                            | Docs          | —                                                   | —                                        | DOC_ONLY           | not compiled                                   |

---

## 4. Dependency Graph

### 4.1 Runtime flow (actual files)

```txt
Task
 └─ scripts/runtime.js
     ├─ Context     в†’ scripts/context-engine.js  (+ config-resolver.js, repo-intel.js)
     ├─ Router      в†’ scripts/route-task.js      (reads triggers/, context/)
     ├─ Impact/Risk в†’ scripts/impact.js, scripts/risk.js
     ├─ Agent sel.  в†’ scripts/agent-selection.js в†’ agent-registry.js в†’ agent-adapter-*.js
     ├─ Adapter     в†’ scripts/host-agent-adapter.js (process-command) | provider adapter
     ├─ Agent proc  в†’ spawn (shell-free via secure-command.js)
     ├─ Verify      в†’ scripts/verification.js в†’ verification-judge.js
     ├─ Rework      в†’ scripts/rework-loop.js
     └─ Evidence    в†’ scripts/evidence.js  (config/evidence-event-schema-v1.json)
```

CLI surface: `npm run runtime` / `runtime:json` в†’ `scripts/runtime.js`; `npm run agent:*` в†’ `scripts/agent-executor.js`.

### 4.2 Installation / configuration plane

```txt
User
 └─ npm run install:agent -- <agent>
     └─ scripts/install-agent.js
         ├─ resolve target  в†’ scripts/agent-paths.js (AGENTS source of truth)
         ├─ layer mapping   в†’ install-agent.js:45-54 (LAYERS / SKIP_LAYERS_PER_PROJECT) ⚠ stale
         ├─ runtime payload в†’ scripts/runtime-payload.js в†’ scripts/adapter-runtime.js
         ├─ native config   в†’ scripts/agent-install-copilot.js (copilot), config-adapter-*.js
         └─ framework loc.  в†’ writeFrameworkLocation (agent-paths.js)
Readiness: scripts/doctor.js (ADAPTER_ROOTS) + agent-readiness.js + agent-readiness-provider-*.js
```

### 4.3 Cycles

**None.** A DFS over the full relative-require graph of all 177 non-example `.js` files found **0 circular dependencies**.

### 4.4 Import-from-wrong-layer / hidden deps

- No production script requires anything under `scripts/test/` or `benchmarks/fixture/`. The only "test-adjacent" item in the runtime payload is `scripts/experiment.js`
  (research) — see FAIF-ARCH-002.
- The event schema is a single source of truth in `config/evidence-event-schema-v1.json`; all 15 emitted `runtime.*` types are declared under its `types` key (0
  undeclared). An initial probe using the key `events` returned false positives; corrected against the actual `types` shape.

---

## 5. Runtime/Core Separation

| Candidate                                  | Verdict                             | Evidence                                                                                                         |
| ------------------------------------------ | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `scripts/experiment.js` in runtime payload | **SUSPICIOUS**                      | `runtime-payload.js` plan lists it among 61 shipped scripts; it is research tooling, not runtime. FAIF-ARCH-002. |
| production в†’ `scripts/test/*`            | SAFE                                | No production `require` into `scripts/test/`.                                                                    |
| production в†’ `benchmarks/fixture`        | SAFE                                | Only the benchmark harness references it.                                                                        |
| production в†’ `docs/` content             | SAFE (by design)                    | Doc layers are data, read by context/rules, not code-coupled.                                                    |
| `prompts/` referenced by installer         | **ARCHITECTURAL VIOLATION (stale)** | `install-agent.js:45` maps to `prompts/commands`, which does not exist. FAIF-CFG-001.                            |

**Payload closure** (`scripts/runtime-payload.js`): 62 scripts, 42 configs, 7 agent configs, **0 missing scripts, 0 unknown config reads**. The payload contract is
self-verifying and clean. (61/55 before the adapter registry landed; the registry is a core dependency, so the closure scanner picked it up automatically and
`docs/LITE-HOST-INSTALL.md` + `docs/EVIDENCE-COHORT-AUDIT.md` were updated to match.)

---

## 6. Agent-Agnostic Audit

Method: every production `scripts/*.js` scanned for provider literals (`cline|copilot|cursor|claude|gemini|codex`) in **executable** lines (comments and pure data-field
declarations excluded). 37 production files contain provider literals; **all 37 are provider-specific modules** (`agent-adapter-*`, `agent-detector-*`,
`agent-readiness-provider-*`, `config-adapter-*`, `agent-install-copilot`, the three registries, `adapter-runtime`) or the shared path table. **Zero provider literals
were found in the generic core** (`context-engine.js`, `route-task.js`, `verification.js`, `config-resolver.js`, the execution orchestrators).

### Generic modules that legitimately hold provider data — INTENTIONAL ADAPTER-SPECIFIC

| File                                                     | Provider data                                                                                                                  | Verdict                                        |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------- |
| `scripts/agent-paths.js:24-101,182,200`                  | `AGENTS` table (name, home, env, adapterRoot) + `resolveAgentHome`/`resolveSkillsDir`; branches for cline/claude/cursor skills | INTENTIONAL — this is the path source of truth |
| `scripts/adapter-runtime.js:8-23,97`                     | `LABELS`, `DEFAULT_ROOTS`, `SPECS`; cursor front-matter + copilot marker branch                                                | INTENTIONAL — adapter layer                    |
| `scripts/install-agent.js:45-54,198,275,414-415,484-487` | `LAYERS`, `SKIP_LAYERS_PER_PROJECT`, copilot/cline branches                                                                    | INTENTIONAL — installer                        |
| `scripts/doctor.js:28,99-156`                            | `ADAPTER_ROOTS`, per-adapter checks                                                                                            | INTENTIONAL — detection                        |
| `scripts/agent-preflight.js:7`                           | `const names = ['codex','claude','cline','cursor-agent','gemini','copilot']`                                                   | INTENTIONAL — preflight                        |

### Hardcoded provider executable names

`agent-preflight.js:7` hardcodes a candidate executable list, including `'cursor-agent'` (a binary name, not the adapter id `cursor`). Intentional for preflight, but it
is a **naming asymmetry**: adapter id в‰  executable name for cursor. Recorded as INFO (FAIF-ARCH-004), later re-investigated and marked **NOT APPLICABLE**: `cursor` is
the agent/adapter id, `cursor-agent` is the executable, and the split is deliberate, documented in docs/AGENT-DETECTION-READINESS.md, and locked by two tests. Preflight
and readiness enumerate executables, so they must use the binary name.

### Environment variables

11 `FAIF_*` env vars are read in production. **All are documented except two**: `FAIF_GAPS_FILE` and `FAIF_HOST_AGENT_TIMEOUT_MS` (FAIF-CFG-002, LOW).

---

## 7. Agent Contract Audit

The agent contract spans: descriptor в†’ registry в†’ selection в†’ adapter в†’ installer в†’ configuration в†’ detection в†’ readiness в†’ execution в†’ health в†’ failure.

- **Descriptor / source of truth:** `scripts/agent-paths.js` `AGENTS` is the canonical table (name, home, env, adapterRoot). `config/agents/<id>.config.json` provides
  runtime-effective config consumed by `config-resolver.js` and the payload (fixed 6-file set + global).
- **Duplication of the same descriptor data (FAIF-ARCH-001, HIGH):** adapter identity is independently redeclared in at least four places:
  1. `scripts/agent-paths.js` `AGENTS` (canonical)
  2. `scripts/adapter-runtime.js` `DEFAULT_ROOTS` / `SPECS` / `LABELS`
  3. `scripts/doctor.js` `ADAPTER_ROOTS` (line 28)
  4. `scripts/test/e2e-real-agent.js` `ADAPTER_SPECS` (line 14) — the test harness keeps its **own** copy

  Evidence: each defines an adapter-root/name table. Adding a 7th adapter requires editing all four plus a matching `config/agents/<id>.config.json` and an
  `agent-detector-<id>.js` / `agent-adapter-<id>.js`. Copilot's absence from `adapters/` (FAIF-ARCH-003) shows the tables already disagree.

- **Agent id vs adapter id:** kept distinct (`process-command` is a provider-neutral execution adapter; `cursor` (adapter) vs `cursor-agent` (executable) differ). Not a
  bug, but a documented asymmetry.
- **Capabilities:** selection is capability-based via `agent-selection.js`; no separate capability re-declaration found. OK.
- **Contract enforcement:** `agent-adapter-contract.js` + `agent-adapter-registry.js` (execution contract) and `config-adapter-contract.js` (config contract), exercised
  by `agent-adapter-contract.test.js` / `agent-contract.test.js`. OK.

---

## 8. Configuration Audit

52 files under `config/`.

- **Source of truth:** `config/agents/global.config.json` (framework layer) + `config/agents/<agentId>.config.json` (agent defaults) + host-owned
  `<project>/.faif/config/**`. `config-resolver.js` composes five ordered layers (documented at its lines 4-11).
- **Machine-readable schema:** `config/evidence-event-schema-v1.json` is the only formal schema; it governs the event/observability contract.
- **Consumption verification:** the `config/agents/*.config.json` files are **loaded by agent id at runtime** (dynamic path `config/agents/<id>.config.json`), not by
  literal filename — `runtime-payload.js:30-32,106-118,269-273` documents this and ships the whole fixed 6-file set. A naive literal-grep reports them "unreferenced";
  that is a **false positive**, resolved here.
- **Duplicate/stale config:** none inside `config/` itself; the stale reference is in code (В§5, `install-agent.js:45`).
- **Undocumented env:** `FAIF_GAPS_FILE`, `FAIF_HOST_AGENT_TIMEOUT_MS` (FAIF-CFG-002).
- **`.github/`, `.husky/`:** `.husky/_/` ignored; `.github/` holds Copilot doc-layer instruction/agent markdown managed by `agent-install-copilot.js`. No orphan config found.

---

## 9. Installation Audit

Install path traced end-to-end (В§4.2). Per-agent divergence:

- **Cline:** layer mapping `commands в†’ prompts/commands` is **stale/non-existent** (FAIF-CFG-001). Global install exports skills via `export-to-cline.js`. Special-cased
  in installer (`SKIP_LAYERS_PER_PROJECT`, cline global bootstrap at `install-agent.js:118,484-487`).
- **Copilot:** has a bespoke native installer (`agent-install-copilot.js`) with stamp file `faif-copilot-install.json` and marker
  `faif-managed: copilot-installation-contract-v1`; handled outside the generic layer copy (`nativeConfigOnly = adapter === "copilot"` at line 198).
  `config-adapter-copilot.js` handles its config surface. Most heavily special-cased adapter.
- **Cursor/Claude/Codex/Gemini:** share the generic layer-copy path; only `adapterRoot` and skills/commands location differ (`agent-paths.js:200`).

Divergences are intentional, but the Cline `prompts/commands` mapping is a genuine defect (FAIF-CFG-001).

---

## 10. Scripts Audit

- 142 production scripts; 123 are referenced by at least one test/runner; **19 have no test reference**. 0 circular dependencies.
- 111 detected as entrypoints (shebang or `require.main === module`); the remainder are libraries/registries. "Entrypoint" is therefore **not** a reliable deadness signal
  — deadness must be proven by callers (В§20).
- `npm test` (`scripts/test/run-tests.js`, 186 KB) is the single test orchestrator; it embeds many inline tests and loads the 26 test files.

**Scripts with no test reference (19)** — mostly provider adapters/detectors/readiness for non-Copilot providers (covered indirectly via the shared contract tests), plus
tooling/data helpers:

`agent-adapter-{claude,codex,cursor,gemini}.js`, `agent-detector-{claude,codex,cursor,gemini}.js`, `agent-readiness-provider-{claude,codex,cursor,gemini}.js`,
`agent-command.js`, `config-adapter-copilot.js`, `changelog-excerpt.js`, `cleanup-standards.js`, `memory.js`, `package-manager.js`, `skillify-data.js`.

Note: `config-adapter-copilot.js` shows "no test reference" by name-based matching, but Copilot config **is** exercised through `copilot-installation.test.js` via a
different import path — a **false negative** in name matching, not a coverage gap. The non-Copilot provider modules are covered indirectly by the generic
adapter/detector/readiness contract tests.

---

## 11. Tests Audit

26 files under `scripts/test/`, orchestrated by `run-tests.js`. **236 pass / 0 fail.** Zero-dep custom harness (no Jest/Mocha — `dependencies` and `devDependencies` are empty).

| Area                                 | Covered by                                                                                                                 | Criticality  |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- | ------------ |
| Runtime end-to-end                   | `e2e-runtime-flow.test.js`, run-tests                                                                                      | high         |
| Agent contract/adapter               | `agent-contract`, `agent-adapter-contract`, `agent-adapters-extended`                                                      | high         |
| Installation / detection / readiness | `agent-installation`, `agent-detection-readiness`, `copilot-installation`, `framework-location`, `host-layer`, `lite-host` | high         |
| Config resolution / closure          | `config-resolver`, `config-closure`                                                                                        | high         |
| Evidence / observability             | `evidence-cohort`, `router-observability`                                                                                  | med          |
| Real-agent E2E                       | `e2e-real-agent.js` + `e2e-real-agent.test.js`                                                                             | high (gated) |
| Windows / bare command               | `windows-bare-command`                                                                                                     | high         |
| Isolation                            | `context-isolation`                                                                                                        | med          |
| Version resolution                   | `version-resolver`                                                                                                         | med          |
| Dependency guardrails                | `dependency-guardrail`, `dependency-sass-policy`                                                                           | med          |
| Real-agent resolution                | `real-agent-resolution`                                                                                                    | med          |
| Example baseline                     | `example-baseline-consistency`                                                                                             | low          |

**Tests that could give false confidence:** the real-agent E2E (`e2e-real-agent.js`) is **gated on a real provider and has not produced a full PASS** (blocked by Copilot
quota, В§12). Its unit tests (`e2e-real-agent.test.js`) validate the _classifier_ and resolver logic, not a real agent run — the suite passing does **not** mean the
real-agent lifecycle is proven. Recorded as NOT PROVEN rather than as a defect.

---

## 12. Real-Agent E2E Audit

Files: `scripts/test/e2e-real-agent.js` (26 KB harness), `scripts/test/e2e-real-agent.test.js` (unit tests for the harness logic).

Checked: agent resolution, adapter resolution, installation, workspace isolation, global isolation, runtime root, layer root, preflight, security, provider refusal, agent
execution, verification, rework, final state, integrity, event sequence, correlation.

Evidence classification:

- **SIMULATED (proven by tests):** agent/adapter resolution (`resolveAgentSpec`, lines 100-158), workspace + global-home isolation (temp `ADAPTER_SPECS` env isolation,
  lines 318-322), provider-refusal classification (now including `402/quota_exceeded`/`free usage limit`), runtime-root/layer-root resolution, event sequence/correlation
  in the simulated lifecycle.
- **REAL AGENT — NOT PROVEN.** The last real Copilot run terminated on provider `HTTP 402 / code: quota_exceeded` (в†’ `REAL_AGENT_UNAVAILABLE`). A real Cursor run was
  unavailable (`cursor-agent` not installed). Therefore `CONFIG_CONSUMED` and a full real-agent lifecycle PASS are **unproven**; simulated evidence must not be presented
  as real-agent evidence.
- **Harness self-containment (FAIF-ARCH-001 evidence):** the harness keeps its own `ADAPTER_SPECS` (line 14) rather than importing `agent-paths.AGENTS` — a fourth copy of
  adapter metadata (В§7).

---

## 13. Security Audit

Static review only; no exploitation, no destructive testing.

| ID           | File:Line                                              | Risk                                           | Attack surface                                                                                                                                                                                                                                                                                                               | Existing mitigation                                                                                                                                                          | Severity                                       |
| ------------ | ------------------------------------------------------ | ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| FAIF-SEC-001 | `scripts/agent-fallback.js`                            | **RESOLVED in 1.5.2** — was: command injection | `spawn(command, { shell: true })` where `command = selected.command.replaceAll('{task}', task).replaceAll('{handoff}', handoff)` (line 25) — a host-configured command string is executed through the shell with task/handoff text interpolated unescaped. Task text containing shell metacharacters reaches `cmd.exe`/`sh`. | None — no escaping. Contradicts the framework's own shell-free contract.                                                                                                     | **HIGH**                                       |
| FAIF-SEC-002 | `scripts/agent-detection.js:19`                        | Contract-vs-code risk                          | Comments and `docs/AGENT-DETECTION-READINESS.md:65,152` assert detection is shell-free and never uses `shell: true`.                                                                                                                                                                                                         | Code confirmed shell-free.                                                                                                                                                   | INFO (contract upheld)                         |
| FAIF-SEC-003 | `scripts/secure-command.js:47`, `package-manager.js:6` | `.cmd` spawn on Windows                        | `.cmd`/`.bat` cannot be spawned without a shell post CVE-2024-27980.                                                                                                                                                                                                                                                         | Deliberate: explicit `comspec /d /c` hop with argv kept separate, no concatenation; `package-manager.js` locates `npm-cli.js` and runs it via `node` (no shell). Documented. | INFO (mitigated)                               |
| FAIF-SEC-004 | `scripts/dev.js:20`                                    | `exec(cmd)`                                    | Runs a fixed, developer-local browser-open command.                                                                                                                                                                                                                                                                          | The interpolated `url` is built from the constant `PORT`; **no untrusted input reaches the shell**, and the only call site is the server-listen callback.                    | INFO — **NOT APPLICABLE**, not a vulnerability |
| FAIF-SEC-005 | `scripts/knowledge-depth-metrics.js`                   | POSIX `grep` dependency                        | The script piped `git ls-files` into `grep "\\.md$"`.                                                                                                                                                                                                                                                                        | **RESOLVED in 1.5.3**: the filter now runs in JS, so only `git` is invoked. It previously died on Windows with "not recognized" (exit 255).                                  | LOW, fixed                                     |

No other `exec`-family execution interpolating untrusted input was found, and no path-traversal sink or arbitrary-path agent execution beyond documented `os.tmpdir()`
usage in the E2E harness.

---

## 14. Windows / Cross-Platform Audit

FAIF targets Windows (this audit ran on Windows/PowerShell) and POSIX. The framework is deliberately cross-platform and documents its Windows constraints.

- **ComSpec hop** for `.cmd` binaries is intentional and correct (`secure-command.js`). (FAIF-SEC-003)
- **PATH resolution without PATHEXT:** `npm` в†’ `npm-cli.js` via `process.execPath` (`package-manager.js`) is the correct Windows workaround.
- **Env isolation:** `run-tests.js:1056-1059` documents that `CLINE_HOME` overrides per-project targets during tests, so it uses a throwaway `HOME` instead — good
  Windows-aware test hygiene.
- **Windows-incompatible tooling: FIXED in 1.5.3.** `knowledge-depth-metrics.js` used to pipe `git ls-files` into POSIX `grep` and therefore could not run in a plain
  Windows shell (reproduced: 'grep' is not recognized, exit 255). The .md selection is now done in JS, so `git` is the only external program. Locked by
  `scripts/test/knowledge-depth-metrics.test.js` (FAIF-CROSS-001 / FAIF-SEC-005).
- **No Unix-only assumptions in the runtime core**; `path.join`/`path.resolve` used consistently; `os.homedir()`/`APPDATA` handled in `agent-paths.js:38`.

---

## 15. Error Handling Audit

Failure categories present: configuration, detection, readiness, command, agent, provider, runtime, verification, rework, security, filesystem, git, timeout, quota, auth.

- Evidence/verification/rework statuses are modelled in the event schema with terminal types `runtime.complete` / `runtime.failed`.
- **Provider refusal classification** is explicit and tested: `REAL_AGENT_UNAVAILABLE` for `402` + quota/billing context, `quota_exceeded`, and `free usage limit`; a bare
  `402` is NOT classified as provider refusal. Auth/policy/free-model/rate-limit categories are preserved distinctly.
- Agent timeout: `runtime.js` enforces an agent timeout and records `TIMEOUT` evidence (exercised by run-tests).
- **False-positive risk:** the classifier change is recent and uncommitted; behavior against a _real_ provider response is validated only by unit tests, not a live run (В§12).

---

## 16. Observability Audit

- **Event model:** all emitted `runtime.*` types are declared in `config/evidence-event-schema-v1.json` under `types` — **0 undeclared**. Required envelope:
  `schemaVersion, eventId, at, type, runId`. Terminal types: `runtime.complete`, `runtime.failed`.
- **Correlation:** `runId` present on every event; `scripts/evidence.js` owns the ledger; verified by `evidence-cohort.test.js` and `router-observability.test.js`.
- **Reconstructability:** from an evidence log the chain Task в†’ Context в†’ Router в†’ Agent в†’ Verification в†’ Rework в†’ Final state **is fully reconstructable**,
  because every stage emits an event with a status and `runtime-agent-selection` / `runtime.routed` / `runtime.verification` / `runtime.rework` /
  `runtime.complete|failed` cover the transitions. Caveat: simulated vs real runs are distinguishable only by their own recorded evidence (В§12).

---

## 17. Documentation Audit

- `README.md`, `USAGE.md` (RU, 57 KB), `USAGE.en.md` (EN, 45 KB), `docs/` (158 files), `CHANGELOG.md`, `commands/` (21) all present. A `usage-sync-check.js` gate keeps
  USAGE/README aligned and passes.
- **All 114 npm scripts are documented** (0 undocumented script targets) and **all 21 commands are referenced** (0 orphan commands).
- **Command-slash vs file drift: NOT APPLICABLE — the original finding was a false positive.** A regex-based check suggested several commands were unnamed. A direct
  comparison shows both `USAGE.md` and `USAGE.en.md` list **21 of 21** commands in their Commands tables, with zero missing and zero extra entries (FAIF-DOC-001).
- **Documentation drift confirmed by code:** the Cline install layer mapping points to `prompts/commands`, but the canonical command layer is `commands/`. `prompts/` is
  legacy (superseded by `commands/` in commit `00c8c28`), and `install-agent.js:45` was not updated during that consolidation. **DOCUMENTATION_DRIFT / stale config**
  (FAIF-CFG-001).
- **`adapters/copilot/` missing:** `adapters/` documents claude/cline/codex/cursor/gemini but not copilot, though copilot is fully supported and tested elsewhere —
  structure/doc inconsistency (FAIF-ARCH-003).
- **EN/RU drift:** both `USAGE.md` and `USAGE.en.md` exist and are gated by `usage-sync-check.js` (passing), so no detected drift.

---

## 18. Dependency Audit

- `package.json` has **no `dependencies` and no `devDependencies`** — fully zero-dep by design. Runtime, CLI, and test harness use only Node built-ins (`fs`, `path`,
  `child_process`, `os`, `url`, …).
- Committed lockfiles: `examples/package-lock.json`, `benchmarks/fixture/package-lock.json` (example/fixture sub-projects — appropriate). No duplicate or suspicious libraries.
- `dependency-guardrail.js` and `dependency-sass-policy.js` enforce the zero-dep / Sass policy; both pass.
- No script references a missing package. Fully compliant.

---

## 19. Git Hygiene

- `.gitignore` covers `node_modules/`, `.cline`, `*.log`, `.DS_Store`, `Thumbs.db`, `__pycache__/`, `nul/con/prn/aux`, `.env*`, `.husky/_/`, `docs/coverage-report.html`,
  `.faif/`, `benchmarks/agents.json`, `test.out`, `validate.out`, `.tmp-*`.
- No generated/runtime/log/database artifacts are committed. `.faif/` (benchmark workspaces) is correctly ignored.
- `git count-objects`: pack 1.86 MiB, 708 loose objects, no garbage.
- **FAIF-GIT-001 (LOW)** — `tmp-diag2.js` empty directory. **DEFERRED**: git cannot track an empty directory, so there is no committed or staged pollution;
  removal needs provenance.

---

## 20. Dead Code / Orphan Files

Evidence-based; nothing is labeled DEAD without a caller/reference search across `package.json`, all code, all tests, and all docs.

| ID            | File                                                          | Evidence                                                                                                                                                                                                                 | Verdict                                                                                                                                                                                   |
| ------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FAIF-DEAD-001 | `prompts/accessibility-check.md`, `prompts/security-check.md` | Zero framework references (only the audit documents mention them). `prompts/` is not in `install-agent.js` `LAYERS`, so it is never shipped; but it IS a documented, counted layer (`MANIFEST.json` has `"prompts": 9`). | **DEFERRED** — not a safe deletion: removing files changes the counted layer, so `npm run manifest` would have to regenerate `MANIFEST.json` and `README.md`. That is a content decision. |
| FAIF-DEAD-002 | `scripts/cleanup-standards.js`                                | 0 references in code, `package.json`, CI, docs or tests; its own header calls it a one-off helper; it would delete 0 files today.                                                                                        | **RESOLVED in 1.5.3** — file removed (`f08f651`).                                                                                                                                         |

**LEGACY (not dead, but superseded):** the remaining 7 `prompts/*.md` still exist alongside the canonical `commands/`, and the installer still references the non-existent
`prompts/commands` path (FAIF-CFG-001).

`benchmarks/fixture/src/lib/*.js` and `gates.js`/`smoke.js` are fixture modules referenced dynamically by the benchmark harness (which is present) — **not** dead.

**No other file is proven dead.** The large set of "not imported by any module" scripts are **CLI entrypoints** driven by `package.json` (`doctor.js`, `install-agent.js`,
`adr.js`, `release.js`, `mdcheck.js`, `experiment.js`, …) — entrypoint status, not deadness. Likewise, most `skills/*.md` are agent-invocable by design and are surfaced
through the installer/context layers rather than by `require`.

---

## 21. Hardcoded Values

| Value                                                | Location                                                                                                    | Class                                                                        |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Adapter names/roots/env                              | `agent-paths.js`, `adapter-runtime.js`, `doctor.js`, `e2e-real-agent.js`                                    | architectural coupling (FAIF-ARCH-001)                                       |
| Provider executables incl. `cursor-agent`            | `agent-preflight.js:7`                                                                                      | legitimate constant (detection candidate list)                               |
| Timeouts `30*60*1000`                                | `agent-adapter-contract.js:43`, `host-agent-adapter.js:14,44`, `benchmark.js:46`, `benchmark-matrix.js:101` | legitimate constant (host path overridable via `FAIF_HOST_AGENT_TIMEOUT_MS`) |
| Lock staleness `15*60*1000`                          | `runtime.js:78`                                                                                             | legitimate constant                                                          |
| Max buffer `8*1024*1024`                             | `runtime.js:307,431`, `agent-fallback.js:26`                                                                | legitimate constant                                                          |
| Config filenames, marker strings (`faif-managed: …`) | various                                                                                                     | legitimate constant (contract)                                               |

No magic numbers materially affecting correctness were found beyond these documented timeout/buffer constants.

---

## 22. Public API / CLI Surface

- **npm scripts:** 114 (all documented). Core: `runtime`, `runtime:json`, `agent:{prepare,run,verify,judge,rework,smoke}`, `verify*`, `install:agent` /
  `install:{global,project,both}`, `doctor`, `context:engine`, `route-task`, `agent:{registry,select}`, `coverage*`, `validate*`, `memory:*`, `evals:*`, `benchmark*`,
  `integration`, `security:audit`, `architecture:audit`, `release:readiness`.
- **CLI commands:** 21 in `commands/`.
- **Env vars:** 11 `FAIF_*` (2 undocumented — FAIF-CFG-002).
- **Agent ids:** cline, copilot, cursor, claude, codex, gemini. **Adapter ids:** those six + `process-command` (provider-neutral execution adapter).
- **Runtime entry points:** `scripts/runtime.js`, `scripts/agent-executor.js`, `scripts/verification.js`, `scripts/context-engine.js`, `scripts/route-task.js`.
- Nothing is marked deprecated; no npm script or command is undocumented. The two undocumented env vars are the only surface gaps.

- Working tree is **dirty** (7 modified + 1 untracked) from a prior in-progress task — not a project hygiene defect, but must not be conflated with the clean `f505126` baseline.

---

## 23. Architecture Diagrams

### 23.1 Current runtime

```txt
Task
  в†“  scripts/runtime.js
Context        в†’ context-engine.js  (config-resolver.js, repo-intel.js; config/agents/*.config.json)
  в†“
Router         в†’ route-task.js      (triggers/, context/)
  в†“
Impact/Risk    в†’ impact.js, risk.js
  в†“
Agent select   в†’ agent-selection.js в†’ agent-registry.js в†’ agent-adapter-<id>.js
  в†“
Adapter        в†’ host-agent-adapter.js (process-command)  |  provider adapter
  в†“
Agent process  в†’ spawn (shell-free via secure-command.js)
  в†“
Verification   в†’ verification.js в†’ verification-judge.js
  в†“
Rework         в†’ rework-loop.js
  в†“
Final state    в†’ evidence.js в†’ runtime.complete | runtime.failed
```

### 23.2 Installation / configuration plane

```txt
User
  в†“  npm run install:agent -- <agent>
install-agent.js
  в†“ resolve target
agent-paths.js (AGENTS source of truth)
  в†“ layer mapping  (install-agent.js:45-54  ⚠ stale for cline)
runtime-payload.js в†’ adapter-runtime.js (runtime bootstrap)
  в†“ native config
agent-install-copilot.js | config-adapter-<id>.js
  в†“ framework location
writeFrameworkLocation (agent-paths.js)
  в†“
Readiness       в†’ doctor.js + agent-readiness.js + agent-readiness-provider-<id>.js
```

### 23.3 Repository structure

```txt
Core / Rules     rules/ policies/ standards/ skills/ personas/ playbooks/ checklists/ triggers/
Runtime          scripts/runtime.js + context/router/agent/verify/rework/evidence pipeline
Agent layer      scripts/agent-* , adapter-runtime.js , agent-adapter-*/detector-*/readiness-*
Config layer     config/*.config.json , config/agents/*.config.json , config-resolver.js
Install layer    scripts/install-agent.js , agent-install-copilot.js , adapter-runtime.js
Commands         commands/ (canonical)   prompts/ (legacy)
Testing          scripts/test/ (26 files) , run-tests.js , e2e-real-agent.js
Documentation    README/USAGE(.en)/docs/CHANGELOG/adapters/ runtime/ snippets/
Tooling          mdcheck/fmcheck/refscheck/yamlcheck/simcheck/linkcheck/stylecheck/coverage/count/usage-sync-check
Experimental     experiment.js benchmark* run-evals learning-loop self-review
```

---

## 24. Findings

Consolidated list, expanded in В§26–§30 with file/line evidence.

- FAIF-SEC-001 (HIGH) — `agent-fallback.js` shell injection. **RESOLVED in 1.5.2** (remediated — see §26).
- FAIF-ARCH-001 (HIGH) — adapter identity duplicated across 4 tables. **RESOLVED in the cleanup batch** (canonical `scripts/adapter-registry.js`; see the batch resolution
  log).
- FAIF-ARCH-002 (MEDIUM) — `experiment.js` shipped in runtime payload. **NOT APPLICABLE — the finding was incorrect**: `experiment.js` is a mandatory runtime dependency
  (see the batch resolution log).
- FAIF-CFG-001 (MEDIUM) — stale `prompts/commands` Cline mapping. **RESOLVED in the cleanup batch**: Cline now installs the canonical `commands/` layer.
- FAIF-CFG-002 (LOW) — 2 undocumented env vars. **RESOLVED in the cleanup batch**: user-facing variables documented in `USAGE.md` / `USAGE.en.md`.
- FAIF-CROSS-001 / FAIF-SEC-005 (LOW) — `knowledge-depth-metrics.js` POSIX `grep`. **RESOLVED in 1.5.3**.
- FAIF-SEC-004 (LOW) — `dev.js exec`. **NOT APPLICABLE** — no untrusted input reaches the shell.
- FAIF-GIT-001 (LOW) — non-ignored `tmp-diag2.js` artifact. **DEFERRED** — git cannot track an empty directory.
- FAIF-DEAD-001 (LOW) — 2 orphaned `prompts/*.md`. **DEFERRED** — documented, counted layer; deletion is a content decision.
- FAIF-DEAD-002 (LOW) — dead `cleanup-standards.js`. **RESOLVED in 1.5.3** — removed.
- FAIF-ARCH-003 (LOW) — missing `adapters/copilot/`. **NOT APPLICABLE — not architecturally required** (see the batch resolution log).
- FAIF-ARCH-004 (INFO) — `cursor` id vs `cursor-agent` executable. **NOT APPLICABLE** — deliberate, documented, test-locked.
- FAIF-DOC-001 (INFO) — USAGE slash-command naming. **NOT APPLICABLE** — all 21 commands documented in both languages.

### Severity counts

| Severity  | Count                                                     |
| --------- | --------------------------------------------------------- |
| CRITICAL  | 0                                                         |
| HIGH      | 0 open, 2 resolved                                        |
| MEDIUM    | 0 open, 1 not applicable, 1 resolved                      |
| LOW       | 0 open, 2 resolved, 2 deferred, 1 not applicable          |
| INFO      | 0 open, 2 not applicable                                  |
| **Total** | **13** (0 open, 8 resolved, 4 not applicable, 2 deferred) |

---

## Batch resolution log (architecture/configuration cleanup batch)

Each entry records only what was actually verified. A finding is marked RESOLVED
or NOT APPLICABLE only with concrete evidence.

### FAIF-ARCH-001 — Adapter identity duplicated across four tables — **RESOLVED**

- **Status:** RESOLVED
- **Resolution:** `scripts/adapter-registry.js` is now the single canonical
  declaration of adapter identity (id, label, env override, default home,
  adapterRoot, runtimeRoot, bootstrap spec, skills layout, installer layer
  overrides). The four previous sources no longer declare anything: they derive
  a view from the registry on each call. Legacy public exports are preserved
  (`agent-paths.AGENTS`, `adapter-runtime.SPECS`/`DEFAULT_ROOTS`, the doctor's
  root list, the E2E `ADAPTER_SPECS`), so no caller had to change.
- **Files:** `scripts/adapter-registry.js` (new, canonical);
  `scripts/agent-paths.js` (AGENTS now `agentsView()`);
  `scripts/adapter-runtime.js` (LABELS/DEFAULT_ROOTS/SPECS now derived views);
  `scripts/doctor.js` (`ADAPTER_ROOTS` now `adapterRootsView()`, the first path
  segment of each adapterRoot); `scripts/install-agent.js` (layer overrides and
  per-project skips now registry-backed); `scripts/test/e2e-real-agent.js`
  (no private table; reads the registry in a child process).
- **Verification:** `scripts/test/adapter-registry.test.js` (7 tests) asserts
  every value matches the pre-consolidation table, that no consumer declares a
  literal table, that `config/agents/<id>.config.json` `nativeConfigDir` equals
  the canonical `adapterRoot`, and that the registry holds no per-host/per-run
  state. A repo-wide search for `AGENTS`/`ROOTS`/`SPECS`/`LABELS`/
  `ADAPTER_ROOTS`/`ADAPTER_SPECS` now returns no independently maintained
  identity table; the only remaining hits are gitignored generated copies under
  `.faif/benchmarks/`. The one real drift the audit did not name is fixed: Codex
  was `Codex` in `adapter-runtime` and `Codex CLI` elsewhere; the registry
  carries `Codex CLI` (the majority value).
- **Note on the E2E harness:** it reads the registry via a short-lived child
  process, not `require`, because `prepareHost` asserts `foreignModules === 0` —
  a direct require would populate `require.cache` and fail that gate. This was
  caught by the existing suite during the migration, not worked around.

### FAIF-CFG-001 — Cline command layer pointed at a non-existent directory

- **Status:** RESOLVED
- **Resolution:** Cline's `commands` layer now maps to the canonical `commands/`
  directory. The old value `prompts/commands` pointed at a directory that exists
  nowhere in the repository (the prompt layer was folded into `commands/`), so
  the Cline command install silently produced no command files.
- **Files:** `scripts/install-agent.js` (override now comes from the registry);
  `scripts/adapter-registry.js` (`cline.layers.commands = 'commands'`).
- **Verification:** an isolated temporary workspace install now writes all 21
  canonical command files to `<project>/.cline/commands/` and creates no
  `prompts/` tree. `scripts/test/adapter-registry.test.js` R5 asserts the
  override equals `commands`, that `prompts/commands` does not exist, and that
  the canonical `commands/` directory is non-empty.

### FAIF-ARCH-002 — `experiment.js` in runtime payload — **NOT APPLICABLE (finding incorrect)**

- **Status:** NOT APPLICABLE — the audit finding was incorrect
- **Resolution:** no code was changed. `scripts/experiment.js` is a mandatory
  runtime dependency, not research tooling that leaked into the payload.
  `runtime.js` requires it directly and calls four of its exports on both the
  initial and the resume path, and the results are rendered into the agent
  handoff. Removing it would break the lifecycle.
- **Files:** none changed. `scripts/test/runtime-payload-boundary.test.js` (new)
  records the conclusion as executable evidence.
- **Verification:** the finding is refuted by these call sites — `runtime.js:32`
  (`require('./experiment')` → design/execution/stats/reproducibility),
  `runtime.js:270,272,273,274` and `runtime.js:376,378,379,380` (state written
  on both paths), and `runtime.js:180-185` (`renderHandoff` prints "Experiment
  designs", "Statistical outcomes", "Experiment reproducibility", "Experiment
  execution evidence"). The new suite asserts all of that, plus that
  `experiment.js` and its config layer are in the payload closure and that the
  closure is complete (0 missing scripts/configs, 0 unknown config reads).

### FAIF-CFG-002 — Undocumented environment variables

- **Status:** RESOLVED
- **Resolution:** a matching "Environment variables" section was added to
  `USAGE.md` (RU) and `USAGE.en.md` (EN), placed after Troubleshooting, with
  matching table-of-contents entries. Only genuinely user-facing variables are
  documented; internal scenario/test variables are named once as explicitly
  non-contract, so their status is discoverable without inviting configuration.
- **Files:** `USAGE.md`, `USAGE.en.md`.
- **Verification:** `scripts/usage-sync-check.js` reports RU 54 headings / EN 54
  headings, in sync. Documented: `FAIF_ROOT`, `FAIF_LAYER_ROOT`,
  `FAIF_COPILOT_HOME`, `FAIF_HOST_AGENT_COMMAND`, `FAIF_HOST_AGENT_TIMEOUT_MS`,
  `FAIF_JUDGE_MODEL`, `FAIF_RUNTIME_FORCE`, `FAIF_EXPORT_TIER`,
  `OPENAI_API_KEY`. Named as internal, not documented as configurable:
  `FAIF_INJECT_FAILURE`, `FAIF_FEEDBACK_DIR`, `FAIF_GAPS_FILE`.

### FAIF-ARCH-003 — Missing `adapters/copilot/`

- **Status:** NOT APPLICABLE — the directory is not architecturally required
- **Resolution:** no directory was created. `adapters/` is a documentation layer
  (`git ls-files adapters` returns five `README.md` files and no code), and
  those READMEs document a _layer placement_ — where FAIF layer directories land
  inside `<project>/.<agent>/`. Copilot is deliberately exempt from that model:
  `install-agent.js:204` sets `nativeConfigOnly` for Copilot and installs an
  empty layer list, because Copilot auto-loads only the instruction and agent
  files recorded in its installation contract. An `adapters/copilot/README.md`
  in the same shape as the other five would therefore document a placement that
  does not happen. Copilot is documented where its contract actually lives:
  `docs/COPILOT-INSTALLATION.md`, plus `docs/AGENT-INSTALLATION-CONTRACT.md`
  and `docs/REAL-AGENT-READINESS.md`.
- **Files:** none created.
- **Verification:** an isolated install of each adapter shows the difference is
  real, not a documentation gap — Cline produces nine layer directories (`rules,
  standards, personas, workflows, playbooks, checklists, commands, triggers,
  context`) while Copilot produces none of them and instead writes
  `copilot-instructions.md`, `instructions/`, `agents/`, `skills/`,
  `faif-copilot-install.json` and `agent-version.json`. The adapter is fully
  wired everywhere identity matters: it is in the canonical registry, has
  adapter/detector/readiness/config modules, and is covered by
  `copilot-installation.test.js` (39 tests).

### Regressions this batch introduced, and how they were closed

The full suite caught two real problems during the migration. Both are recorded
here because a "green" claim without them would have been wrong.

1. **`export-to-cline` fixture could not resolve its dependency.** `agent-paths.js`
   now requires `adapter-registry.js`, but the test fixture copied only
   `agent-paths.js` next to the script under test, so three `export-to-cline`
   tests failed with `Cannot find module './adapter-registry'`. Fixed in
   `scripts/test/run-tests.js` (`fixtureExport` now copies the module chain).
   This was a harness gap, not a product defect: the installed host already ships
   the registry because it is in the payload closure.
2. **The documented payload size went stale.** Adding a core module moved the
   closure from 61 to 62 scripts (and 55 to 56 core), so
   `example-baseline-consistency.test.js` correctly rejected the numbers quoted
   in `docs/LITE-HOST-INSTALL.md` and `docs/EVIDENCE-COHORT-AUDIT.md`. Both docs
   now state 62/56. The gate that caught it is itself the reason the number is
   trustworthy.

---

## 25. Critical Issues

**None.** No CRITICAL findings. The framework builds, validates, and tests green; the runtime core is agent-agnostic; no destructive or remote-exploit path exists in the
framework itself.

---

## 26. High Priority Issues

### FAIF-SEC-001 — Command injection in `agent-fallback.js` — **FIXED in 1.5.2**

- **Severity:** HIGH (at audit time) → **RESOLVED**
- **File:** `scripts/agent-fallback.js` (+ the single call site `scripts/runtime.js:317`)
- **Original evidence:** `const command = selected.command.replaceAll('{task}', task).replaceAll('{handoff}', handoff || '');` followed by
  `spawn(command, { cwd: root, shell: true, ... })`. `task` and `handoff` are unescaped task content, executed via the shell.
- **Original impact:** Task/handoff text containing shell metacharacters was interpreted by `cmd.exe`/`sh` (command injection). It also broke the framework's own stated
  shell-free execution contract (`secure-command.js`, `package-manager.js`, `docs/AGENT-DETECTION-READINESS.md`).
- **Why it mattered:** It was the only place in production where FAIF built a command string and handed it to a shell.
- **Action taken (completed):** The existing `secure-command` abstraction was reused — no new execution layer. `buildInvocation()` renders the template and reduces it to
  a program plus argv via `tokenize` + `resolveSpawn`, and the injected `spawn` now receives `(file, args, options)`. The Windows `.cmd` case still resolves through the
  established ComSpec hop with argv kept separate. Public semantics are unchanged: selection, task/handoff meaning, exit codes, the `stdout`/`stderr` tail, `childEnv`,
  the reported `command` string, the `runtime.agent-fallback` event, and the runtime lifecycle.
- **Regression proof:** `scripts/test/agent-fallback-security.test.js` (11 tests, registered in `npm test`). Reverting the fix to `shell: true` fails 5 of the 11,
  including the static no-shell guard and the marker-file injection payloads.

### FAIF-ARCH-001 — Adapter identity duplicated across four tables **RESOLVED**

- **Severity:** HIGH
- **Files:** `scripts/agent-paths.js:24-101,182,200`; `scripts/adapter-runtime.js:8-23`; `scripts/doctor.js:28`; `scripts/test/e2e-real-agent.js:14`
- **Evidence:** Four independent declarations of adapter names/roots/env — `AGENTS` (canonical), `DEFAULT_ROOTS`/`SPECS`/`LABELS`, `ADAPTER_ROOTS`, and `ADAPTER_SPECS`.
  Copilot's absence from `adapters/` (FAIF-ARCH-003) demonstrates the tables already disagree.
- **Impact:** Adding or renaming an adapter requires synchronized edits in ≥4 places plus a `config/agents/<id>.config.json` and detector/adapter modules. Missing one
  diverges silently. The E2E harness keeping a private copy means it can disagree with production.
- **Why it matters:** This is the primary structural obstacle to a clean, extensible agent-agnostic architecture — it is where the cost of "add a provider" lives.
- **Recommended action:** Make `agent-paths.js AGENTS` (or `config/agents/*.config.json`) the single source of truth; have `adapter-runtime.js`, `doctor.js`, and the E2E
  harness derive from it. _(Not performed.)_

---

## 27. Medium Priority Issues

### FAIF-ARCH-002 — Research script shipped in runtime payload **NOT APPLICABLE (finding incorrect)**

- **Severity:** MEDIUM
- **File:** `scripts/experiment.js`, included by `scripts/runtime-payload.js` in the 61-script plan
- **Evidence:** The payload plan lists `experiment.js` among shipped scripts; it is experimental tooling, not runtime.
- **Impact:** Payload bloat; blurs the runtime/core boundary; risks pulling research tooling into consumer installs.
- **Recommended action:** Exclude research/eval scripts from the payload allow-list, or document why `experiment.js` is required. _(Not performed.)_

### FAIF-CFG-001 — Stale Cline command-layer mapping

- **Severity:** MEDIUM
- **File:** `scripts/install-agent.js:45` — `cline: { policies: "rules/policies", commands: "prompts/commands" }`
- **Evidence:** `prompts/commands` does not exist on disk (`Test-Path prompts/commands` в†’ False). The canonical command layer is `commands/` (21 files). `prompts/` is
  the legacy directory superseded by `commands/` in commit `00c8c28`.
- **Impact:** The Cline install maps its `commands` slot to a non-existent path; the real `commands/` are not wired to Cline. Functional Cline slash-command install is
  likely broken or silently a no-op.
- **Why it matters:** DOCUMENTATION_DRIFT / stale configuration — code still points at the pre-consolidation layout.
- **Recommended action:** Point the Cline `commands` mapping at `commands/` (verify against `export-to-cline.js` / Cline convention), then retire `prompts/`. _(Not performed.)_

---

## 28. Low Priority Issues

- **FAIF-SEC-004 (LOW)** — `scripts/dev.js:20` uses `exec(cmd)`. **NOT APPLICABLE**: the command is a fixed browser-open built from the constant `PORT`; no untrusted
  input reaches the shell.
- **FAIF-SEC-005 / FAIF-CROSS-001 (LOW)** — POSIX `grep`. **RESOLVED in 1.5.3**: the `.md` filter moved into JS; the script ran and failed on a real Windows host before
  the fix.
- **FAIF-CFG-002 (LOW)** — `FAIF_GAPS_FILE` and `FAIF_HOST_AGENT_TIMEOUT_MS` are read in production but not documented.
- **FAIF-GIT-001 (LOW)** — untracked `tmp-diag2.js` (an empty directory). **DEFERRED**: git does not track empty directories, so it never appears in `git status` and
  `git add` refuses it; there is no pollution to fix, and removal needs provenance.
- **FAIF-DEAD-001 (LOW)** — 2 orphaned `prompts/*.md`. **DEFERRED**: `prompts/` is a documented, counted layer (`MANIFEST.json` "prompts": 9), so deleting files forces a
  manifest regeneration - a content decision, not dead-code cleanup.
- **FAIF-DEAD-002 (LOW)** — dead `scripts/cleanup-standards.js`. **RESOLVED in 1.5.3**: removed after proving 0 references.
- **FAIF-ARCH-003 (LOW)** — `adapters/copilot/` doc directory is missing though copilot is fully supported and tested elsewhere.

---

## 29. Recommended Remediation Plan (not executed)

### P0 — before further development

- **1.** ~~Fix FAIF-SEC-001~~ **DONE (1.5.2)**: `agent-fallback.js` now renders through `secure-command.tokenize` + `resolveSpawn` and spawns `spawnSync(file, args, …)`.
- **2.** ~~Fix FAIF-CFG-001~~ DONE: Cline installs the canonical `commands/` layer.
- **3.** ~~Decide the FAIF-ARCH-001 direction~~ DONE: `scripts/adapter-registry.js` is canonical.

### P1 — after P0

- **4.** ~~Consolidate adapter identity~~ DONE: all consumers derive from the registry.
- **5.** ~~Exclude research scripts~~ NOT APPLICABLE: `experiment.js` is required by the runtime (see the batch resolution log).
- **6.** ~~Add `adapters/copilot/` or document its omission~~ NOT APPLICABLE: documented as not required (see the batch resolution log).
- **7.** ~~Document the two env vars~~ DONE: user-facing variables are documented in `USAGE.md` / `USAGE.en.md`.

### P2 — technical debt / improvements

- **8.** ~~Remove orphaned `prompts/*.md`~~ **DEFERRED**: counted layer, content decision. ~~Remove dead `cleanup-standards.js`~~ **DONE (1.5.3)**.
- **9.** ~~Make `knowledge-depth-metrics.js` cross-platform~~ **DONE (1.5.3)**.
- **10.** ~~Clean `tmp-diag2.js`~~ **DEFERRED**: git cannot track an empty directory; removal needs provenance.
- **11.** ~~Manual USAGE slash-command pass~~ **NOT APPLICABLE**: all 21 commands are documented in both languages.

---

## 30. Proposed Future Architecture

Directional guidance derived from the findings (high-level only; not a change plan):

- **One adapter registry.** `config/agents/<id>.config.json` (or `agent-paths.AGENTS`) becomes the single declaration of an adapter's name, roots, env, executable, and
  native-config layout. `adapter-runtime.js`, `doctor.js`, detectors, and the E2E harness all derive from it (eliminates FAIF-ARCH-001).
- **Uniform shell-free execution.** Every agent invocation, including fallback, goes through one hardened spawn layer built on `secure-command.js` (eliminates
  FAIF-SEC-001 and the `cursor`/`cursor-agent` naming asymmetry by declaring the executable in config).
- **Layer consolidation.** `prompts/` folded into `commands/`; `standards/`/`playbooks/`/`checklists/` alignment kept explicit.
- **Explicit payload tiers.** Runtime payload vs tooling vs experimental declared as distinct install tiers (formalizing FAIF-ARCH-002).
- **Contract-first tests.** Keep the strong contract/registry tests; extend them to assert the single-source-of-truth invariant (no duplicate adapter tables).

---

## 31. Audit Limitations

1. **Real-agent lifecycle not proven.** The real Copilot run is blocked by provider quota (`HTTP 402 / quota_exceeded`); a real Cursor run is unavailable (`cursor-agent`
   not installed). Real-agent E2E evidence is therefore SIMULATED-only (В§12). This audit does not claim a real-agent PASS.
2. **Static analysis limits.** Deadness/orphan claims are based on require/import/reference search across `package.json`, code, tests, and docs; dynamically computed
   references (files loaded by id at runtime) can appear "unreferenced" under static grep — this was corrected for `config/agents/*.config.json` and
   `config-adapter-copilot.js`.
3. **Non-app toolchain absent.** `lint`/`typecheck`/`build` are not defined (framework, not an application); the TypeScript in `snippets/` is documentation examples and
   is not compiled or type-checked.
4. **Working tree was dirty at audit start** (7 modified + 1 untracked from a prior task). The baseline is the working tree; `f505126` is the reference commit. The
   uncommitted classifier change is noted in В§15/В§12 but not separately remediated.
5. **Provider-name scan scope.** The agent-agnostic audit targeted the 6 known providers; an unknown provider name would not be flagged, though the 4-table duplication
   (FAIF-ARCH-001) is provider-agnostic and applies to any addition.
6. **No dynamic or exploit testing performed** (per audit rules); FAIF-SEC-001 was a static-analysis finding (never exploited) and has since been remediated — see §26.

### 31.1 Working-tree pre-existing changes (not part of this audit)

At audit start the tree already contained an in-progress, uncommitted fix to the real-agent provider-refusal classifier (`402 quota_exceeded` / `free usage limit` в†’ `REAL_AGENT_UNAVAILABLE`):
modified — `CHANGELOG.md`, `commands/doctor.md`, `docs/REAL-AGENT-READINESS.md`, `scripts/doctor.js`, `scripts/install-agent.js`, `scripts/test/e2e-real-agent.js`,
`scripts/test/run-tests.js`; untracked — `scripts/test/e2e-real-agent.test.js`. These predate and are independent of this audit; this report changed none of them.

---

## 32. Final Assessment

FAIF is a **mature, well-tested, zero-dependency governance framework** with a genuinely agent-agnostic runtime core. Objective evidence: 236/236 tests pass,
`npm run validate` clean (including stylecheck, coverage, usage-sync, and the dependency guardrail), 0 circular dependencies, complete event schema (0 undeclared events),
exact runtime payload closure (0 missing), all 114 npm scripts and 21 commands documented, and provider literals confined to provider-specific modules with none in the
generic core.

No CRITICAL issues were found. The two HIGH findings are (1) a real command-injection surface in `agent-fallback.js` that contradicts the framework's own shell-free
contract, and (2) adapter identity duplicated across four tables — the main obstacle to a clean, extensible agent-agnostic architecture. The MEDIUM findings (research
script in the payload; a stale Cline `prompts/commands` mapping) are contained. The remainder are LOW/INFO hygiene and documentation items: two orphaned legacy prompt
files, one dead migration script, a missing `adapters/copilot/` doc dir, two undocumented env vars, one untracked artifact, and one POSIX-only tooling script.

The architecture is fundamentally sound and close to its stated goal. The highest-value next step is unifying the adapter registry and eliminating the single
`shell: true` execution path — after which the remaining items are cleanup. Per the audit's mandate, **no remediation was performed**; the baseline above is the objective
reference for the follow-up remediation plan.
