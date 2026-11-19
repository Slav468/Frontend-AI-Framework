# Evidence Cohort Audit

**Status:** audited · no production change required · contract locked by regression test
**Scope:** the `evidence` / `experiment` / `replication` / `validation` / `regression` /
`learning` cohort and the benchmark/eval tooling around it.
**Method:** every statement below was read from the code, configs and the installed
runtime payload — not from file names.

---

## 1. Inventory

`Called by` lists real `require('./x')` edges found in `scripts/`. `Core` means the
module is inside the Runtime Core closure (`CORE_ENTRYPOINTS` → transitive closure,
see `scripts/runtime-payload.js`).

| Component           | Path                          | Category                               | Core | Produces                                                                                               | Consumes                   | Storage                                                                                              | Called by                                      | Consumers                                        |
| ------------------- | ----------------------------- | -------------------------------------- | :--: | ------------------------------------------------------------------------------------------------------ | -------------------------- | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------ |
| evidence.js         | `scripts/evidence.js`         | runtime evidence (dispatcher)          | yes  | provenance, counterfactual, reconciliation, quality gates, retention, archive index, archive integrity | runtime events, executions | `.faif/evidence-provenance`, `.faif/experiments`                                                     | runtime.js                                     | runtime.js, handoff                              |
| experiment.js       | `scripts/experiment.js`       | runtime evidence (dispatcher)          | yes  | design, execution, statistical outcome, reproducibility                                                | —                          | `.faif/experiments`                                                                                  | runtime.js, evidence.js, replication.js        | evidence.js, replication.js, validation-intel.js |
| replication.js      | `scripts/replication.js`      | runtime evidence (dispatcher)          | yes  | replication queue, worker, result reconciliation                                                       | executions                 | `.faif/experiments`                                                                                  | runtime.js                                     | runtime.js                                       |
| validation-intel.js | `scripts/validation-intel.js` | validation infrastructure (dispatcher) | yes  | attribution, test effectiveness, causal graph, adaptive validation, policy learning, portfolio         | executions, runtime events | `.faif/attribution`, `.faif/adaptive-validation`, `.faif/causal-evidence`, `.faif/validation-policy` | runtime.js, experiment.js                      | runtime.js                                       |
| regression.js       | `scripts/regression.js`       | regression (dispatcher)                | yes  | regression registry, test synthesis                                                                    | decisions, ADRs, memory    | `.faif/regression-registry`, `.faif/test-synthesis`                                                  | runtime.js, experiment.js, validation-intel.js | runtime.js                                       |
| learning-loop.js    | `scripts/learning-loop.js`    | runtime evidence                       | yes  | learning candidates, recurrence                                                                        | runtime outcome            | `.faif/learning`, `memory/`                                                                          | runtime.js                                     | runtime.js                                       |
| evidence-bundle.js  | `scripts/evidence-bundle.js`  | export CLI                             |  no  | evidence bundle (11 lines)                                                                             | runtime state/events       | reads `.faif`                                                                                        | **nobody**                                     | host only                                        |
| evidence-export.js  | `scripts/evidence-export.js`  | export CLI                             |  no  | evidence export (11 lines)                                                                             | runtime state              | reads `.faif`                                                                                        | **nobody**                                     | host only                                        |
| benchmark.js        | `scripts/benchmark.js`        | benchmark tooling                      |  no  | baseline measurements                                                                                  | spawns runtime             | none                                                                                                 | **nobody**                                     | operator only                                    |
| benchmark-matrix.js | `scripts/benchmark-matrix.js` | benchmark tooling                      |  no  | matrix measurements                                                                                    | spawns runtime             | none                                                                                                 | **nobody**                                     | operator only                                    |
| run-evals.js        | `scripts/run-evals.js`        | eval tooling                           |  no  | eval results                                                                                           | spawns evals               | `evals/results`                                                                                      | **nobody**                                     | operator only                                    |
| evals-check.js      | `scripts/evals-check.js`      | eval tooling                           |  no  | eval staleness report                                                                                  | eval results               | reads `evals`                                                                                        | **nobody**                                     | operator only                                    |

Supporting dispatchers: in-file comments such as `// (was scripts/evidence-retention.js)`
and `// (was scripts/test-effectiveness.js)` show the cohort was already consolidated
into these entry points, as proposed in `docs/archive/advisory-layer-audit.md`.

**Not a violation:** the six core cohort modules are production runtime components.
`runtime.js` requires them at module scope and calls them unconditionally inside
`run()`; their results are persisted as run evidence, printed in the handoff contract
and consumed by `verification-metrics.js` to decide accept vs. rework. Their names
(`experiment-*`) are historical, not experimental status.

**Clean separation already in place:** benchmark and eval tooling is not shipped to
hosts at all (`node scripts/runtime-payload.js` → 66 scripts, none from that group).

---

## 2. Evidence lifecycle (as implemented)

```text
generation      runtime.js run() → provenance / counterfactual / experiments /
                executions / replication / attribution / adaptive validation /
                regression / learning candidates
      ↓
normalization   per-subsystem `validate()`; outcomes constrained to
                PASS | FAIL | INCONCLUSIVE (counterfactual, execution, worker results)
      ↓
storage         append-only JSONL under a config-declared root, retention-capped
                (e.g. evidence-provenance: maxRecords 1000)
      ↓
aggregation     evidence-quality (scoreEvidence), evidence-quality-gates
                (provenance × reproducibility × statistics), validation-portfolio,
                causal graph, archive index
      ↓
validation      provenance-reconciliation (provenance records vs. runtime events),
                test-effectiveness, statistical-outcome, archive-integrity
      ↓
replication     replication-queue (DUE/BLOCKED) → replication-worker →
                worker-result-reconciliation
      ↓
reporting       handoff (renderHandoff), runtime.routed event, runtime state,
                evidence-bundle.js / evidence-export.js (host-facing CLIs)
```

Stages that do **not** exist today, stated rather than invented:

```text
cross-cohort aggregation into one store    NOT PRESENT
normalization to a shared record schema   NOT PRESENT (each subsystem owns its shape)
benchmark / eval reading run evidence     NOT PRESENT (benchmarks spawn the runtime,
                                                    they do not read its evidence)
```

## 3. Cohort model

A **cohort** is the set of evidence records produced by one subsystem of a single
run. The model uses only fields that already exist — nothing was added for symmetry.

| Property                         | Where it comes from today                                                                                                                             |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Identity**                     | `<subsystem prefix>-<hash>` or `<prefix>-<timestamp>`, e.g. `prov-…`, `exp-…`, `design-…`, `exec-…`, `rep-…`, `worker-…`, `validation:…`, `TEST-…`    |
| **Source**                       | `sourceId` on provenance records; `experimentId` on executions; `queueId` / `contractId` on replication                                               |
| **Task / run association**       | `task` (required by provenance records), `runId`, `attempt` — the runtime supplies the correlation                                                    |
| **Timestamp / version**          | `at` / `recordedAt` per record; `engine` per config (`evidence-provenance-v2.16`, …)                                                                  |
| **Agent information**            | deliberately absent — records describe the _run_, not the host agent; keeping it out is what makes the cohort agent-agnostic                          |
| **Runtime context**              | `environmentId` on executions and worker contracts                                                                                                    |
| **Relationship between records** | `experimentId` links queue → execution → worker result; `sourceId` plus `allowedSourcePrefixes` link a provenance record to the artifact it describes |
| **Lifecycle / status**           | outcomes `PASS\|FAIL\|INCONCLUSIVE`; freshness `FRESH\|STALE\|EXPIRED\|ARCHIVED\|UNKNOWN`; queue state `DUE\|BLOCKED`                                 |

Storage convention (uniform, config-driven): `path.join(<project>, CONFIG.root, CONFIG.<file>)`.
`.faif/experiments` is deliberately shared by 12 configs, one file per record type.

---

## 4. Duplication findings

| #   | Finding                                                                                                                                                                                             | Verdict                              | Reason                                                                                                                                                                                                                                                         |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | `hash()` exists in 6 modules; five slice 12 hex chars, `replication.js` slices 16                                                                                                                   | **LEAVE AS-IS**                      | The length is part of the persisted ID contract (`design-<hash>`). Unifying it would rewrite identifiers of existing evidence.                                                                                                                                 |
| D2  | `readJsonl` in `evidence.js` (takes `(project, name)`, caps at `CONFIG.maxRecords`) vs `validation-intel.js` (takes a file, caps at `CONFIG.eventLimit`, parses per line)                           | **LEAVE AS-IS**                      | Different contracts and different record limits — not the same function twice.                                                                                                                                                                                 |
| D3  | `projectOf()` CLI arg resolver duplicated in `evidence.js`, `experiment.js`, `replication.js`                                                                                                       | **LEAVE AS-IS**                      | Three identical one-liners reachable only from CLIs; extracting them adds a core module for no behavioural gain.                                                                                                                                               |
| D4  | Cohort IDs use ~10 prefix conventions; the only enumeration is `provenance-reconciliation-v2.json: allowedSourcePrefixes` (5 entries)                                                               | **LEAVE AS-IS + DOCUMENTED**         | That vocabulary is scoped to one consumer (what reconciliation accepts as input), not a registry. Inventing a global ID scheme would be a new contract; widening the accepted list would change validation behaviour. §3 documents the real scheme.            |
| D5  | `provenance-reconciliation` (`evidence.js:118`) and test effectiveness (`validation-intel.js:61`) read `.faif/runtime-events.jsonl` as a literal, while every cohort storage path comes from config | **LEAVE AS-IS — documented finding** | The event stream is a **runtime-owned** artifact declared by `runtime-integrity.js` (`CONFIG.eventsFile`). Moving that declaration into the cohort would edit runtime-owned constants — outside this task's scope. The coupling is one-directional and stable. |
| D6  | Config loading differs: `require('../config/x.json')` in `validation-intel.js` vs `fs.readFileSync(path.join(ROOT,'config',…))` elsewhere                                                           | **LEAVE AS-IS**                      | Both resolve inside the installed payload; changing it is cosmetic and touches the core load path.                                                                                                                                                             |
| D7  | Domain logic (provenance, counterfactual, replication, attribution, regression, learning)                                                                                                           | **KEEP**                             | Not duplicated — distinct concerns with distinct storage and distinct validation.                                                                                                                                                                              |
| D8  | Benchmark/eval scripts (`benchmark*.js`, `run-evals.js`, `evals-*.js`, `*audit.js`)                                                                                                                 | **KEEP OUT OF CORE**                 | Not shipped, not called by the runtime. Locked by regression test.                                                                                                                                                                                             |
| D9  | Superseded standalone modules (`evidence-retention.js`, `test-effectiveness.js`, `replication-*.js`, …)                                                                                             | **CONSOLIDATED — already done**      | Absorbed into the dispatchers; only the `(was scripts/…)` comments remain. No action.                                                                                                                                                                          |
| D10 | `feedback.js` / `feedback-store.js` legacy path                                                                                                                                                     | **LEAVE AS-IS**                      | Framework-location resolution still accepts `.faif/config/feedback.json` as a legacy locator; that contract is owned elsewhere.                                                                                                                                |
| D11 | `provenance-reconciliation-v2.json: allowedSourcePrefixes` is read by **no code** (verified by search)                                                                                              | **LEAVE AS-IS + documented**         | It is a declared vocabulary, not an enforced one. Its `design:` entry is the CLI subcommand namespace, not the `design-<hash>` record id. Enforcing it would require deciding what a source id is — a new contract, not a cleanup.                             |
| D12 | `evidence-archive-index-v2.json` and `archive-integrity-v2.json` both reference `retention.jsonl`                                                                                                   | **LEAVE AS-IS**                      | One writer (evidence-retention), two readers. A shared ledger read by several aggregates is the intended shape, not a collision.                                                                                                                               |

**Net result: no consolidation of code is justified.** The cohort is already one
dispatcher per concern, storage is config-driven, and the remaining similarities are
either contract-defining (D1) or cosmetic (D3, D6).

---

## 5. Consequences for the architecture

- The Runtime Core legitimately contains the evidence cohort. The invariant worth
  protecting is the other one: the core must stay independent of benchmark / eval /
  audit / test infrastructure. That holds and is now locked by a regression test.
- Record shapes stay owned by their subsystem. A shared envelope would be a new
  persistence contract and would break readers of every existing `.faif` file.
- ID stability is a compatibility surface: changing a generated id is a schema change.

---

## 6. How this is locked

`scripts/test/evidence-cohort.test.js` (5 tests) turns the audit into a gate:

| Test | Locks                                                                                                                                                                    |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| EC 1 | the cohort is a **production runtime dependency** — its modules stay in the core closure and `runtime.js` keeps requiring them (prevents a future "cleanup" of the core) |
| EC 2 | benchmark / eval / audit tooling stays out of the core **and** out of the payload (Runtime/Core boundary, re-asserted at cohort scope)                                   |
| EC 3 | cohort storage is config-declared, never hardcoded in a module, and never a runtime-owned path                                                                           |
| EC 4 | the runtime owns its artifacts; no cohort module writes `runtime-state.json` / `runtime-events.jsonl` / `runtime-integrity.json` / `runtime.lock`                        |
| EC 5 | the documented status vocabulary (`PASS\|FAIL\|INCONCLUSIVE`, freshness, queue state, source-id prefixes) still matches the configs                                      |

Two assertions were removed while writing it, because the code disproved them rather
than because they were inconvenient: record files are **not** required to be unique
per config (D12), and a config declaring a `root` need not declare its own record file
(`memory-v2.json` is a content store, `replication-worker-v2.json` derives storage
from the execution/result configs).
