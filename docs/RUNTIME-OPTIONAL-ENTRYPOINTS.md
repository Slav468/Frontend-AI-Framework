# Runtime / Optional Entrypoints

**Status:** split implemented · payload 62 → 61 · mandatory core unchanged (55)
**Scope:** which shipped scripts a host _must_ have, and which it only _may_ use.
**Method:** every statement below comes from the require/child-process closure, the
host bootstrap text and the host-facing command layer — not from file names.

---

## 1. Current architecture

`install-agent.js` ships `runtimePayload.plan(ROOT).scripts` — the closure of every
declared entrypoint. Until now that closure had one undifferentiated list, so two
different questions had the same answer: _"what does the lifecycle need?"_ and
_“what may a host invoke?”_.

## 2. Problem

- A host received `dependency-guardrail.js` — a policy gate that backs
  `npm run verify:dependencies` **in the framework repository** and is referenced by
  no bootstrap instruction, no host command and no runtime module.
- Conversely, the scripts the lifecycle genuinely cannot run without were not
  distinguished from the ones it never touches, so "minimal runtime host" could not be
  reasoned about — only guessed.

## 3. Before dependency graph

```text
ENTRYPOINTS (26, undifferentiated)
  ├─ runtime.js, host-agent-adapter.js, context-engine.js    ← lifecycle roots
  ├─ agent-executor.js, feedback-command.js, memory.js,
  │  rework-loop.js, report-gap.js, dependency-guardrail.js  ← mixed in
  └─ impact.js, risk.js, verification.js, …                  ← core, host-invokable

payload closure = 62   core closure = 55   "the other 7" = unclassified
```

## 4. Target architecture

```text
FAIF Runtime
├── Core Runtime (mandatory)          CORE_ENTRYPOINTS → 55 modules
│   ├── context / routing             context-engine.js + its child scripts
│   ├── agent execution               host-agent-adapter.js
│   ├── verification / rework         verification*.js, inline in runtime.js
│   └── runtime evidence              evidence cohort (6 modules, EC 1)
│
└── Optional Runtime (shipped)        OPTIONAL_ENTRYPOINTS → 6 modules
    ├── execution bridge              agent-executor.js
    ├── framework-level operations    feedback-command.js, feedback-store.js
    ├── knowledge store               memory.js
    ├── standalone rework CLI         rework-loop.js
    └── /report-gap host command      report-gap.js

Tooling (never shipped)
    benchmark · eval · audit · coverage · guardrail
```

No directory layout changes: the separation is a **dependency** fact expressed in
data, not a file move.

## 5. After dependency graph

```text
CORE_ENTRYPOINTS     (3) → closure 55
OPTIONAL_ENTRYPOINTS (6) → +6, each adding only itself
payload              = 55 + 6 = 61
not shipped          dependency-guardrail.js + all benchmark/eval/audit tooling
```

`plan()` now reports `core` **and** `optional`, so `core + optional === payload` is
assertable rather than implied.

## 6. Mandatory runtime modules

The 55-module core closure: lifecycle orchestration (`runtime.js`), context
(`context-engine.js`, `context-metrics.js`, `context-quality.js`, `config-resolver.js`),
routing (`route-task.js`, `repo-intel.js`), agent abstraction (`agent-adapter-*`,
`agent-detector-*`, `agent-selection.js`), verification (`verification*.js`),
impact/risk/review (`impact.js`, `risk.js`, `self-review.js`, `constraints.js`),
integrity and events (`runtime-integrity.js`, `event-schema.js`), the evidence cohort
(`evidence.js`, `experiment.js`, `replication.js`, `validation-intel.js`,
`regression.js`, `learning-loop.js`), and their transitive dependencies.

## 7. Optional modules

|  Module                |  Why it is optional                                              |  Why it still ships                                     |
|  --------------------- |  --------------------------------------------------------------- |  -----------------------------------------------------  |
|  `agent-executor.js`   |  the lifecycle never calls it                                    |  named by the host bootstrap as the execution bridge    |
|  `feedback-command.js` |  same                                                            |  named by the bootstrap for framework-level operations  |
|  `feedback-store.js`   |  same (store behind feedback-command)                            |  required by feedback-command                           |
|  `memory.js`           |  regression/learning read it as a _store_, not as a runtime call |  a host capability                                      |
|  `rework-loop.js`      |  the runtime reworks inline                                      |  standalone CLI a host may run                          |
|  `report-gap.js`       |  nothing in the lifecycle calls it                               |  documented by the `/report-gap` host command           |

## 8. Tooling modules

Benchmark (`benchmark.js`, `benchmark-matrix.js`), eval (`run-evals.js`,
`evals-*.js`), audit (`*-audit.js`), coverage/smoke/long-run, and now
`dependency-guardrail.js` — none reach a host, locked by T8c and T8d.

## 9. Payload comparison

|                                   |  Before           |  After               |
|  -------------------------------- |  ---------------: |  -----------------:  |
|  payload (shipped)                |  62               |  **61**              |
|  core closure                     |  55               |  **55**              |
|  optional                         |  unclassified (7) |  **6** (classified)  |
|  `missingScripts` / `coreMissing` |  0 / 0            |  0 / 0               |

**Removed from hosts:** `dependency-guardrail.js` (1 module).
**Retained in core:** all 55 — the lifecycle is unchanged.
**Moved to optional:** 6, by declaration rather than deletion.
**Moved to tooling:** 1.

**Honest note on the size of the win:** only one module could be removed without
either breaking a documented host capability or doing the separate _lite-host install_
task. The architecture was already minimal at the core level; what was missing was the
_proof_, and that is what `OPTIONAL_ENTRYPOINTS` + T8d now provide.

## 10. Compatibility constraints

- `plan().scripts` still holds **everything a host may run** — install behaviour is
  unchanged apart from the one removed operator tool.
- `ENTRYPOINTS` is still exported and still the full set; `CORE_ENTRYPOINTS` keeps its
  meaning. Both changes are additive exports only.
- No runtime, router, agent, framework-location, version-resolver or event-schema
  change. No file was moved or renamed. No dynamic `require` was introduced.
- An installed host that invoked `dependency-guardrail.js` directly would lose it — no
  such invocation exists in the bootstrap, the adapter READMEs, the host command layer
  or any runtime module (verified by search before the change).

## 11. Test evidence

`scripts/test/host-layer.test.js` → **HL T8d** (new): tiers are declared and
non-overlapping; an optional module is never inside the core closure; an optional
entrypoint adds only itself; `core + optional === payload`; both closures complete;
the guardrail is not shipped; and a **fresh install** contains every mandatory and
optional script while containing no operator tooling.

Unchanged and re-run: HL T8, T8a, T8b, T8c (the Runtime/Core boundary), HL T9, the
installed-host E2E (A–E), Router Observability (RO 1–5) and Evidence Cohort (EC 1–5).

## 12. Known limitations

- `plan().optional` reports the _delta_, not a separately installable tree. Shipping
  only the core is the **lite-host install** task, deliberately not done here.
- The remaining 16 declared entrypoints are core modules a host may also invoke
  directly (the bootstrap names `impact.js`, `risk.js`, `verification.js`,
  `verification-judge.js`). They are core _and_ host-facing, so they belong to no
  optional list — stated here rather than forced into a third tier.
- `dependency-guardrail.js` remains in the repository and runs as the last step of
  `npm run validate` (so both a developer and the CI `validate` job execute it);
  `npm run verify:dependencies` remains the direct command. It is simply no longer
  shipped to hosts. Its execution path and what PASS/FAIL mean are documented in
  `policies/dependencies/version-policy.md`.
