# NPM Scripts Audit — FAIF 1.5.1

> **Update 2026-12-04:** the **P0** below (5 names, 1 target, divergent
> behaviour) is resolved in PR #120: the byte-identical duplicate
> `install:cline` (bound to `--global` while docs described per-project) is
> removed; `install:global` / `install:project` / `install:both` remain as
> distinct-flag entry points, and all docs point at the canonical commands.
> This document is preserved as the 1.5.1 snapshot it was written against.

**Audit date:** 2026-09-29
**Commit:** `99056e2` (main, == origin/main)
**Environment:** Windows (MINGW64 bash), Node v24.18.0, npm 11.18.0, warm FS cache
**Mode:** read-only analysis of the command surface. No runtime, CI, test or
`package.json` change was made.

Notation used throughout:

| Marker             | Meaning                                                          |
| ------------------ | ---------------------------------------------------------------- |
| **FACT**           | Verified by reading a file or running a command. Evidence cited. |
| **FINDING**        | Result of analysis over FACTs.                                   |
| **RECOMMENDATION** | Proposed change. Not implemented.                                |
| **UNKNOWN**        | Insufficient data. Explicitly not guessed.                       |

---

## 1. Executive summary

FAIF ships **114 npm scripts** in the root package, plus 7 in two satellite packages.
The surface is functional and mostly well-wired: the validator chain, the test suite,
the health gate and the manifest gate are all genuinely used and all correctly
exit-coded.

The audit did **not** find "too many commands" as the primary problem. It found
**three provable defects** and one **quantified duplication of CI work**:

1. **P0 — `install:global`, `install:project`, `install:both` do not implement their own
   name.** All three are the bare string `node scripts/install-agent.js`.
   `install-agent.js` selects scope only from `--global` / `--both` / `--scope=`. So
   `npm run install:global -- cline` performs a **per-project** install. README lines
   170-172 and `docs/AGENT-INSTALLATION-CONTRACT.md:89-95` instruct the user to append
   `--global` by hand, which papers over the defect instead of fixing it. A public
   command that reports success while doing something else.

2. **P1 — `validate:fast` silently lost 4 checks relative to `validate`.**
   `npm run validate` runs 14 processes. `scripts/validate-parallel.js` runs 10.
   Missing: `stylecheck`, `evals-staleness`, `regression.js validate`,
   `dependency-guardrail.js`. `config/release-gates-v1.json:11-15` declares
   `validate:fast` a **blocking release gate**, and `integration-suite.js:10` builds the
   hardening gate on it. The release gate is therefore weaker than the local gate. This
   is a regression, not an optimisation — and CHANGELOG 616-617 shows the identical bug
   class in the same file was already fixed once, with a regression test
   (`run-tests.js:3472-3476`) that covers the neighbouring entry but not this one.

3. **P1 — `hardening:audit` is a blocking release gate that CI never runs.**
   Declared at `config/release-gates-v1.json:18`; absent from every step in
   `.github/workflows/validate.yml`. Its unique gates `large-repo:smoke` and
   `integration-suite` never execute in CI.

4. **P1 (measured) — CI runs the 175-second test suite twice per job.**
   `npm test` is a standalone CI step _and_ gate #1 of `runtime:final-audit`, which is a
   later CI step. Same for `security:audit` and `architecture:audit`. With the two-Node
   matrix that is **~350 s of measured duplicated work per push**.

Two smaller findings matter for honesty. The README and USAGE docs state the validator
count as "9" and "8" respectively, while the real numbers are 14 and 10 — three different
wrong numbers in three places, and the load-bearing one ("the same validators") is what
licenses treating a 10-validator gate as equivalent to a 14-validator one. And
`validate-parallel.js` does not actually parallelise: it uses `spawnSync` inside a
`.map()` (`validate-parallel.js:64`), which is sequential. Measured: `validate` 2.74 s vs
`validate:fast` 2.71 s — inside noise.

**Optimisation priority, stated plainly:** the validators are _not_ the bottleneck. They
cost ~2.7 s. The test suite costs 175 s. Any work that does not touch the duplicate
`npm test` execution is cosmetic.

---

## 2. Full inventory

### 2.1 Packages discovered

| Package                          | package.json                       | Scripts | Tracked             | Notes                                      |
| -------------------------------- | ---------------------------------- | ------- | ------------------- | ------------------------------------------ |
| `frontend-ai-framework`          | `/package.json`                    | 114     | yes                 | Zero-dependency. `private: true`.          |
| `frontend-ai-framework-examples` | `/examples/package.json`           | 2       | yes                 | Only package with a dependency tree.       |
| `faif-benchmark-fixture`         | `/benchmarks/fixture/package.json` | 5       | yes                 | Hermetic, no installed deps by design.     |
| 40 benchmark arms                | `.faif/benchmarks/**/package.json` | 40      | **no** (gitignored) | Generated by benchmark runs. Out of scope. |

**Supported total: 121 scripts.** `find . -name package.json -not -path '*/node_modules/*'`
returns 43 files; 40 of them are transient benchmark arms under `.faif/`.

### 2.2 Satellite packages

**examples/package.json** (2)

| Script       | Command                         | Purpose                                                            |
| ------------ | ------------------------------- | ------------------------------------------------------------------ |
| `test`       | `vitest run`                    | React/TS example tests. CI step "Examples: tests" with `CI: true`. |
| `type-check` | removed 2026-11-19              | Root gate was vacuous (no TS in `scripts/`, `checkJs` off); the real check is `type-check:examples`. |

**benchmarks/fixture/package.json** (5)

| Script      | Command                   | Purpose                                         |
| ----------- | ------------------------- | ----------------------------------------------- |
| `test`      | `node smoke.js`           | Behavioural smoke over plain-CJS logic modules. |
| `typecheck` | `node gates.js typecheck` | Fixture type gate, no `tsc` needed.             |
| `lint`      | `node gates.js lint`      | Fixture lint gate.                              |
| `build`     | `node gates.js build`     | Fixture build gate.                             |
| `gate`      | `node gate.js`            | Aggregate fixture gate.                         |

**FINDING:** these 5 fixture scripts are never invoked by `npm run` at the root. They are
executed by the benchmark harness as literal commands. Not a defect; recorded so the
inventory is complete.

### 2.3 Root package.json — all 114 scripts, grouped by responsibility

"Ref" = number of files in the repository (md, yml, json, js, sh; excluding
`node_modules`, `.git`, `.faif`, `coverage`) containing the literal string
`npm run <name>`. Full per-script classification is in section 8.

#### A. Validation & quality gates (16)

| Script               | Command                                     | Purpose                          | Ref |
| -------------------- | ------------------------------------------- | -------------------------------- | --- |
| `validate`           | 14 chained validators                       | Full content + policy gate       | 31  |
| `validate:fast`      | `node scripts/validate-parallel.js --check` | Release-gate validator subset    | 11  |
| `validate:cline`     | `node scripts/refscheck.js . cline`         | Trigger resolution, cline layout | 3   |
| `stylecheck`         | `node scripts/stylecheck.js`                | scripts/ style freeze            | 2   |
| `usage-sync-check`   | `node scripts/usage-sync-check.js`          | RU/EN USAGE heading parity       | 1   |
| `coverage`           | `node scripts/coverage.js`                  | Coverage report, non-failing     | 4   |
| `coverage:check`     | `node scripts/coverage.js --check`          | Coverage gate                    | 3   |
| `coverage:html`      | `node scripts/build-coverage.js`            | HTML dashboard                   | 4   |
| `coverage:dev`       | `node scripts/dev.js`                       | Local dashboard server           | 2   |
| `health`             | `node scripts/health.js`                    | Repo health aggregate            | 10  |
| `manifest`           | `node scripts/count.js`                     | Rewrite MANIFEST + README counts | 20  |
| `layer:audit`        | `node scripts/layer-audit.js`               | Cross-layer similarity           | 2   |
| `architecture:audit` | `node scripts/architecture-audit.js`        | Boundary + doc contract          | 2   |
| `security:audit`     | `node scripts/security-audit.js`            | Static secret/shell scan         | 3   |
| `resources:check`    | `node scripts/resource-limits.js`           | Resource policy limits           | 0   |
| `hardening:audit`    | `node scripts/hardening-audit.js`           | 5-gate hardening aggregate       | 0   |

#### B. Tests & examples (5)

| Script                | Command                                | Purpose                            | Ref |
| --------------------- | -------------------------------------- | ---------------------------------- | --- |
| `test`                | `node scripts/test/run-tests.js`       | 602-test suite                     | 2   |
| `test:e2e:real-agent` | `node scripts/test/e2e-real-agent.js`  | Real-agent E2E                     | 6   |
| `test:examples`       | `node examples/run-ci.js`              | npm ci + tsc + vitest for examples | 4   |
| `type-check:examples` | `npm run type-check --prefix examples` | tsc only                           | 4   |
| `integration`         | `node scripts/integration-suite.js`    | `npm test` + `validate:fast`       | 1   |

#### C. Evals (4)

| Script            | Command                               | Purpose                       | Ref |
| ----------------- | ------------------------------------- | ----------------------------- | --- |
| `evals:check`     | `node scripts/evals-check.js`         | Validate eval task catalogue  | 5   |
| `evals:staleness` | `node scripts/evals-staleness.js`     | Eval freshness, non-strict    | 0   |
| `evals:run`       | `node scripts/run-evals.js`           | Run harness (incl. retention) | 6   |
| `evals:prune`     | `node scripts/prune-evals-results.js` | Prune results only            | 1   |

#### D. Installation & export (8)

| Script                | Command                               | Purpose                   | Ref |
| --------------------- | ------------------------------------- | ------------------------- | --- |
| `install:agent`       | `node scripts/install-agent.js`       | Canonical installer       | 13  |
| `install:cline`       | `node scripts/install-agent.js cline` | Installer pinned to cline | 5   |
| `install:global`      | `node scripts/install-agent.js`       | **DEFECT — 9.1**          | 2   |
| `install:project`     | `node scripts/install-agent.js`       | **DEFECT — 9.1**          | 2   |
| `install:both`        | `node scripts/install-agent.js`       | **DEFECT — 9.1**          | 2   |
| `export:cline-skills` | `node scripts/export-to-cline.js`     | Skill export to Cline UI  | 4   |
| `doctor`              | `node scripts/doctor.js`              | Installed-copy integrity  | 8   |
| `release`             | `node scripts/release.js`             | Version/changelog release | 7   |

#### E. Runtime & execution lifecycle (16)

| Script                | Command                                            | Purpose                   | Ref |
| --------------------- | -------------------------------------------------- | ------------------------- | --- |
| `runtime`             | `node scripts/runtime.js`                          | Runtime CLI               | 5   |
| `runtime:json`        | `node scripts/runtime.js --json`                   | Machine-readable runtime  | 0   |
| `runtime:final-audit` | `node scripts/runtime-final-audit.js`              | Local aggregate, 7 checks | 2   |
| `runtime:integrity`   | `node scripts/runtime-integrity.js`                | Evidence integrity        | 1   |
| `runtime:long-run`    | `node scripts/runtime-long-run.js`                 | Long-run lock harness     | 1   |
| `agent:prepare`       | `node scripts/agent-executor.js --command=prepare` | Executor prepare          | 1   |
| `agent:run`           | `node scripts/agent-executor.js --command=run`     | Executor run              | 1   |
| `agent:verify`        | `node scripts/agent-executor.js --command=verify`  | Executor verify           | 1   |
| `agent:judge`         | `node scripts/agent-executor.js --command=judge`   | Executor judge            | 0   |
| `agent:rework`        | `node scripts/agent-executor.js --command=rework`  | Executor rework           | 0   |
| `verify`              | `node scripts/verification.js`                     | Verification CLI          | 0   |
| `verify:json`         | `node scripts/verification.js --json`              | Verification, JSON        | 2   |
| `verify:judge`        | `node scripts/verification-judge.js`               | Judge evidence            | 4   |
| `verify:loop`         | `node scripts/rework-loop.js`                      | Rework loop               | 2   |
| `verify:confidence`   | `node scripts/verification-confidence.js`          | Confidence metrics        | 0   |
| `verify:remediation`  | inline `node -e "...remediation-plan..."`          | Remediation plan          | 0   |

#### F. Context, routing, memory, learning (17)

| Script              | Command                                     | Purpose                 | Ref |
| ------------------- | ------------------------------------------- | ----------------------- | --- |
| `context:engine`    | `node scripts/context-engine.js`            | Context selection       | 6   |
| `context:detect`    | `node scripts/detect-context.js`            | Fill `context/stack.md` | 3   |
| `context:quality`   | `node scripts/context-quality.js`           | Context quality metrics | 0   |
| `context:metrics`   | `node scripts/context-metrics.js`           | Context measurement     | 2   |
| `route-task`        | `node scripts/route-task.js`                | Router                  | 1   |
| `repo-intel`        | `node scripts/repo-intel.js`                | Repository intelligence | 6   |
| `memory:init`       | `node scripts/memory.js init`               | Memory store init       | 1   |
| `memory:validate`   | `node scripts/memory.js validate`           | Memory store validate   | 1   |
| `memory:query`      | `node scripts/memory.js query`              | Memory query            | 1   |
| `memory:quality`    | `node scripts/memory-quality.js quality`    | Quality report          | 1   |
| `memory:use`        | `node scripts/memory-quality.js use`        | Usage report            | 1   |
| `memory:decay`      | `node scripts/memory-quality.js decay`      | Decay report            | 1   |
| `memory:invalidate` | `node scripts/memory-quality.js invalidate` | Invalidate entries      | 1   |
| `learning:analyze`  | `node scripts/learning-loop.js analyze`     | Learning analysis       | 3   |
| `learning:capture`  | `node scripts/learning-loop.js capture`     | Capture outcome         | 3   |
| `learning:validate` | `node scripts/learning-loop.js validate`    | Learning gate           | 2   |
| `resolve:versions`  | `node scripts/version-resolver.js`          | Version resolution      | 2   |

#### G. Evidence, benchmark, reporting (16)

| Script                   | Command                                    | Purpose                     | Ref |
| ------------------------ | ------------------------------------------ | --------------------------- | --- |
| `evidence`               | `node scripts/evidence.js`                 | Evidence store              | 12  |
| `evidence:export`        | `node scripts/evidence-export.js`          | Evidence export             | 2   |
| `evidence:events`        | `node scripts/event-schema.js`             | Event schema check          | 1   |
| `evidence:bundle`        | `node scripts/evidence-bundle.js`          | Evidence bundle             | 2   |
| `repro`                  | `node scripts/reproducibility.js`          | Reproducibility manifest    | 2   |
| `repro:compare`          | `node scripts/reproducibility-compare.js`  | Compare repro manifests     | 3   |
| `repro:audit`            | `node scripts/reproducibility-audit.js`    | Repro audit                 | 1   |
| `benchmark`              | `node scripts/benchmark.js`                | Single-run baseline vs FAIF | 3   |
| `benchmark:matrix`       | `node scripts/benchmark-matrix.js`         | Repeated-run orchestration  | 2   |
| `benchmark:matrix:check` | `node scripts/benchmark-matrix.js --check` | Matrix manifest gate        | 1   |
| `benchmark:taxonomy`     | `node scripts/failure-taxonomy.js`         | Failure taxonomy            | 1   |
| `experiment`             | `node scripts/experiment.js`               | Experiment runner           | 3   |
| `replication`            | `node scripts/replication.js`              | Replication queue           | 3   |
| `trace`                  | `node scripts/unified-trace.js`            | Unified trace               | 2   |
| `replay`                 | `node scripts/replay.js`                   | Trace replay                | 1   |
| `report`                 | `node scripts/execution-report.js`         | Execution report            | 2   |

#### H. Analysis / advisory (13)

| Script               | Command                                   | Purpose                 | Ref |
| -------------------- | ----------------------------------------- | ----------------------- | --- |
| `impact`             | `node scripts/impact.js`                  | Impact analysis         | 1   |
| `impact:json`        | `node scripts/impact.js --json`           | Impact, JSON            | 2   |
| `risk`               | `node scripts/risk.js`                    | Risk analysis           | 2   |
| `risk:json`          | `node scripts/risk.js --json`             | Risk, JSON              | 1   |
| `conventions`        | `node scripts/conventions.js`             | Convention detection    | 3   |
| `conventions:json`   | `node scripts/conventions.js --json`      | Conventions, JSON       | 2   |
| `dependencies:intel` | `node scripts/dependency-intel.js`        | Dependency intelligence | 3   |
| `dependencies:json`  | `node scripts/dependency-intel.js --json` | Dependencies, JSON      | 2   |
| `constraints`        | `node scripts/constraints.js`             | Constraint detection    | 1   |
| `constraints:json`   | `node scripts/constraints.js --json`      | Constraints, JSON       | 2   |
| `self-review`        | `node scripts/self-review.js`             | Self review             | 1   |
| `self-review:json`   | `node scripts/self-review.js --json`      | Self review, JSON       | 2   |
| `validation-intel`   | `node scripts/validation-intel.js`        | Validation intelligence | 3   |

#### I. Agent readiness / selection (9)

| Script                | Command                                   | Purpose                   | Ref |
| --------------------- | ----------------------------------------- | ------------------------- | --- |
| `agent:readiness`     | `node scripts/agent-readiness.js`         | DRY_RUN readiness report  | 2   |
| `agent:preflight`     | `node scripts/agent-preflight.js`         | Host executable detection | 3   |
| `agent:registry`      | `node scripts/agent-registry.js`          | Adapter registry          | 1   |
| `agent:health`        | `node scripts/agent-registry.js --health` | Registry health           | 0   |
| `agent:select`        | `node scripts/agent-selection.js`         | Agent selection           | 3   |
| `agent:host`          | `node scripts/host-agent-adapter.js`      | Host adapter              | 1   |
| `agent:smoke`         | `node scripts/agent-adapter-smoke.js`     | Adapter smoke             | 2   |
| `verify:dependencies` | `node scripts/dependency-guardrail.js`    | Dependency policy gate    | 7   |
| `regression`          | `node scripts/regression.js`              | Regression registry       | 1   |

#### J. Authoring, diagnostics & entrypoints (10)

| Script                      | Command                                     | Purpose                            | Ref |
| --------------------------- | ------------------------------------------- | ---------------------------------- | --- |
| `onboard`                   | `node scripts/onboard.js`                   | Interactive stack interview        | 6   |
| `adr`                       | `node scripts/adr.js`                       | Create numbered ADR                | 4   |
| `skillify`                  | `node scripts/skillify.js`                  | Skill generation                   | 4   |
| `scenarioify`               | `node scripts/scenarioify.js`               | Scenario generation                | 3   |
| `report-gap`                | `node scripts/report-gap.js`                | Log framework gap                  | 11  |
| `diagnostics`               | `node scripts/diagnostics.js`               | Unified diagnostics                | 5   |
| `security:review-preflight` | `node scripts/security-review-preflight.js` | Machine preflight for human review | 1   |
| `release:readiness`         | `node scripts/release-readiness.js`         | Release gate status report         | 2   |
| `large-repo:smoke`          | `node scripts/large-repo-smoke.js`          | 1000-file scan                     | 1   |
| `faif`                      | `node scripts/faif-cli.js`                  | CLI dispatcher alias               | 0   |

### 2.4 Structural facts about the script table

**FACT:** all 114 commands resolve. `health.js:41-56` validates that every
`node scripts/X.js` target exists on disk; it reports no missing files.

**FACT:** three scripts do not match the `node scripts/*.js` shape:

| Script                | Command                                | Why it matters                                                                                           |
| --------------------- | -------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `test:examples`       | `node examples/run-ci.js`              | Valid; different package root.                                                                           |
| `type-check:examples` | `npm run type-check --prefix examples` | Valid; delegates to the examples package.                                                                |
| `verify:remediation`  | inline `node -e "..."`                 | **Not covered by the `health.js` integrity check**, which only matches `node\s+scripts\/([\w/.-]+\.js)`. |

**FACT:** `scripts/*.js` = 143 files. 85 are wired as npm entrypoints. **58 are modules**
`require`d by other scripts and never executed directly: `agent-paths.js`,
`runtime-payload.js`, `secure-command.js`, `package-manager.js`, `lib.js`, `fmcheck.js`,
`linkcheck.js`, `simcheck.js`, `yamlcheck.js`, `remediation-plan.js` and others.

**FACT:** `fmcheck.js`, `linkcheck.js`, `simcheck.js`, `yamlcheck.js` are invoked by
`validate` and `validate-parallel` but have **no dedicated npm script**. That is correct —
they are sub-validators, and `health.js` only checks scripts that npm declares.

---

## 3. Dependency graph

### 3.1 Public entrypoints

```txt
npm test                    -> scripts/test/run-tests.js          (node:test, 602 tests)
npm run validate            -> 14 sequential node processes
npm run validate:fast       -> scripts/validate-parallel.js --check
npm run health              -> scripts/health.js  (+ count.js --check, git)
npm run doctor              -> scripts/doctor.js
npm run manifest            -> scripts/count.js        [WRITES MANIFEST.json + README.md]
```

### 3.2 `npm run validate` — 14 steps, fully sequential (`package.json:10`)

```txt
validate
 |-1  mdcheck.js
 |-2  fmcheck.js
 |-3  refscheck.js . root
 |-4  yamlcheck.js
 |-5  simcheck.js
 |-6  linkcheck.js
 |-7  stylecheck.js
 |-8  coverage.js --check
 |-9  count.js --check
 |-10 usage-sync-check.js
 |-11 evals-check.js
 |-12 evals-staleness.js
 |-13 regression.js validate
 `-14 dependency-guardrail.js   -> requires version-resolver.js
```

14 processes joined by `&&`. First failure aborts.

### 3.3 `validate:fast` — `validate-parallel.js` (10 steps)

```txt
validate-parallel.js
 |- "Parallel phase" (VALIDATORS, 7)  <- spawnSync inside .map()  => SEQUENTIAL
 |    mdcheck, fmcheck, yamlcheck, simcheck, linkcheck, evals-check, usage-sync-check
 `- "Sequential phase" (SEQUENTIAL, 3)
      refscheck . root, coverage --check, count --check
```

**FACT (9.2):** `stylecheck`, `evals-staleness`, `regression validate` and
`dependency-guardrail` are **absent**. `validate:fast` is a strict subset of `validate`,
10 of 14.

**FACT (performance):** line 64 is
`const parallelResults = VALIDATORS.map((v) => runValidator(v));` and `runValidator` uses
`spawnSync`. The "Parallel phase" heading at line 63 and the header comment "run
independent validators concurrently for speed" are inaccurate — execution is strictly
sequential.

### 3.4 Aggregator graph

```txt
runtime-final-audit.js  (lines 8-14)
 |- tests           -> scripts/test/run-tests.js        (175 s)
 |- security        -> scripts/security-audit.js
 |- architecture    -> scripts/architecture-audit.js
 |- validation      -> scripts/validate-parallel.js --check
 |- resources       -> scripts/resource-limits.js
 |- agent-readiness      (custom; accepts exit 0 or 2)
 `- live-lock-safety     (static read of runtime.js source)

hardening-audit.js  (line 3)
 |- security        -> security-audit.js
 |- resource        -> resource-limits.js
 |- architecture    -> architecture-audit.js
 |- large-repo      -> large-repo-smoke.js
 `- integration     -> integration-suite.js
                        |- npm test
                        `- npm run validate:fast

security-review-preflight.js  (lines 15-22)
 |- static-security-audit -> security-audit.js
 |- architecture-audit    -> architecture-audit.js
 |- hardening-audit       -> hardening-audit.js  (=> npm test, 175 s)
 |- validator-suite       -> validate-parallel.js --check
 `- 5x checklist section presence in docs/SECURITY-REVIEW-CHECKLIST.md

integration-suite.js  (line 10)
 `- gates = [['test'], ['validate:fast']]  via package-manager.js (Windows-safe)
```

### 3.5 Recursion check

**FACT:** `security:review-preflight -> hardening:audit -> integration-suite -> npm test`
is a real path that reaches the 175 s test suite. The cycle closes at `run-tests.js:2966`,
which asserts on the **source text** of `security-review-preflight.js` and never executes
it.

**FINDING:** no unbounded runtime recursion exists today. The cycle is latent: if that
test were ever changed to _execute_ the preflight, it would recurse into `npm test`
indefinitely. Worth a source comment; not a current defect.

### 3.6 Payload graph (what reaches an installed host)

`runtime-payload.js` partitions shipped scripts into `CORE_ENTRYPOINTS` (3),
`OPTIONAL_ENTRYPOINTS` (6) and `ENTRYPOINTS` (19 more). Everything else is explicitly
"framework-repo / operator tooling (npm scripts, CI gates)".

**FACT:** `dependency-guardrail.js` is deliberately excluded from the payload, with the
reasoning recorded in the source: it backs `npm run verify:dependencies` in the repo and
is referenced by no bootstrap instruction.

**FINDING:** the npm script surface and the shipped runtime payload are cleanly separated
by design. Audit scripts (`security-audit`, `architecture-audit`, `hardening-audit`,
`runtime-final-audit`, `coverage`, `layer-audit`, `large-repo-smoke`,
`integration-suite`, `validate-parallel`, `dev`) are repo tooling and correctly do not
ship. `host-layer.test.js:264-273`, `lite-host.test.js:36-40` and
`evidence-cohort.test.js:37-39` enforce that invariant.

---

## 4. Duplication analysis

### 4.1 Command duplication

**FACT:** 114 scripts collapse to **85 unique target files**. 18 groups hold aliases.

| Group            | Scripts                                                                                                             | Target                          | Assessment                                                 |
| ---------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------- | ---------------------------------------------------------- |
| install          | `install:agent`, `install:cline`, `install:global`, `install:project`, `install:both`                               | `install-agent.js`              | **5 names, 1 target, divergent behaviour — P0**            |
| agent executor   | `agent:prepare/verify/judge/rework/run`                                                                             | `agent-executor.js --command=*` | Correct dispatch. Keep.                                    |
| memory (store)   | `memory:init/validate/query`                                                                                        | `memory.js <sub>`               | Correct dispatch. Keep.                                    |
| memory (quality) | `memory:quality/use/decay/invalidate`                                                                               | `memory-quality.js <sub>`       | Correct dispatch. Keep.                                    |
| learning         | `learning:analyze/capture/validate`                                                                                 | `learning-loop.js <sub>`        | Correct dispatch. Keep.                                    |
| json pairs (11)  | `verify`, `runtime`, `impact`, `risk`, `conventions`, `dependencies:json`, `constraints`, `self-review`, `coverage` | `X.js` / `X.js --json`          | **Intentional machine-readable surface.** Not duplication. |
| others           | `agent:registry` / `agent:health`; `benchmark:matrix` / `:check`                                                    | flag variants                   | Intentional.                                               |

### 4.2 Functional duplication — how many independent paths run one check

**FACT (counted across all orchestrator sources):**

| Check                   | Independent execution paths                                                            |
| ----------------------- | -------------------------------------------------------------------------------------- |
| `security:audit.js`     | **4** — CI step; `runtime:final-audit`; `hardening:audit`; `security-review-preflight` |
| `architecture-audit.js` | **4** — CI step; `runtime:final-audit`; `hardening:audit`; `security-review-preflight` |
| `count.js --check`      | **4** — `validate`; `health`; `validate-parallel`; CI MANIFEST step                    |
| `run-tests.js`          | **3** — CI step; `runtime:final-audit`; `integration-suite`                            |
| `validate-parallel.js`  | **2** — `runtime:final-audit`; `integration-suite`                                     |
| `resource-limits.js`    | **3** — `runtime:final-audit`; `hardening:audit`; release-gates                        |

### 4.3 Pipeline duplication

**FACT — the CI sequence per job (`.github/workflows/validate.yml`):**

| #    | Step                                       | Line   | Measured cost                 |
| ---- | ------------------------------------------ | ------ | ----------------------------- |
| 1    | `npm run validate`                         | 36     | 2.74 s                        |
| 2    | `node scripts/evals-staleness.js --strict` | 41     | 0.15 s                        |
| 3    | `npm test`                                 | 44     | **174.9 s**                   |
| 4    | `npm run health`                           | 49     | 1.06 s                        |
| 5    | `npm run security:audit`                   | 55     | 1.37 s                        |
| 6    | `npm run architecture:audit`               | 59     | ~0.10 s                       |
| 7    | `npm run runtime:final-audit`              | 66     | **174.0 s**                   |
| 8-10 | Examples: ci / type-check / test           | 78-93  | not measured (needs `npm ci`) |
| 11   | MANIFEST freshness                         | 96-103 | ~0.3 s                        |

**FINDING:** steps 3 and 7 overlap almost completely. Step 7 re-runs `run-tests.js`
(step 3), `security-audit.js` (step 5) and `architecture-audit.js` (step 6). Steps 1 and 7
overlap on 10 of 14 validators. Measured duplicated cost: **~174 s per job**, times a
2-entry matrix.

**FINDING:** step 2 is not pure duplication of step 1's non-strict `evals-staleness` —
`--strict` is the failing variant. Keeping both is correct defence-in-depth.

### 4.4 Coverage duplication — intentional, must not be removed

| Overlap                                                                                                                                  | Why it is not redundancy                                                                                                                                                              |
| ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm test` runs validators on the real repo (`run-tests.js:453-524`) **and** `npm run validate` runs the same validators                 | The test asserts **stdout content** (`assert.match(r.stdout, /All validators passed/)`), not just exit code. It is a contract test on validator output, which `validate` cannot make. |
| `runtime:final-audit` re-derives `live-lock-safety` by reading `runtime.js` source for the literal `A live owner is authoritative`       | A _static_ invariant assertion (`runtime-final-audit.js:34`), not a re-run. Cheap, and it guards a security-relevant property.                                                        |
| `runtime:final-audit` sets `scope: { localOnly: true, invokesRealAgent: false, humanReviewIncluded: false }` and `excludedExternalGates` | Truthfulness metadata. Removing any of it would let the report be mistaken for a full release gate.                                                                                   |
| `validate` runs `evals-staleness` non-strict; CI runs it again with `--strict`                                                           | Different exit semantics. Both required.                                                                                                                                              |

---

## 5. Usage analysis

### 5.1 Classification

Legend: **CI** = in a workflow step. **Gate** = declared in
`config/release-gates-v1.json`. **Code** = invoked from another script.

| Script                                                                                                                                                                                                                                              | CI     | Gate    | Code                                | Ref          | Public?               |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------- | ----------------------------------- | ------------ | --------------------- |
| `validate`                                                                                                                                                                                                                                          | yes    | no      | husky                               | 31           | Public                |
| `test`                                                                                                                                                                                                                                              | yes    | yes     | final-audit, integration            | 2            | Public                |
| `health`                                                                                                                                                                                                                                            | yes    | no      | —                                   | 10           | Public                |
| `doctor`                                                                                                                                                                                                                                            | no     | no      | faif-cli                            | 8            | Public                |
| `manifest`                                                                                                                                                                                                                                          | yes    | no      | husky                               | 20           | Public                |
| `security:audit`                                                                                                                                                                                                                                    | yes    | yes     | 3 orchestrators                     | 3            | CI                    |
| `architecture:audit`                                                                                                                                                                                                                                | yes    | no      | 3 orchestrators                     | 2            | CI                    |
| `runtime:final-audit`                                                                                                                                                                                                                               | yes    | no      | —                                   | 2            | CI                    |
| `hardening:audit`                                                                                                                                                                                                                                   | **no** | **yes** | preflight                           | 0            | Gate-only             |
| `validate:fast`                                                                                                                                                                                                                                     | no     | **yes** | final-audit, integration, preflight | 11           | Gate                  |
| `agent:preflight`                                                                                                                                                                                                                                   | no     | **yes** | —                                   | 3            | Gate                  |
| `agent:readiness`                                                                                                                                                                                                                                   | no     | no      | final-audit                         | 2            | Public                |
| `resources:check`                                                                                                                                                                                                                                   | no     | no      | final-audit                         | 0            | Internal              |
| `evals:staleness`                                                                                                                                                                                                                                   | no     | no      | validate                            | 0            | Internal              |
| `integration`                                                                                                                                                                                                                                       | no     | no      | hardening                           | 1            | Internal              |
| `large-repo:smoke`                                                                                                                                                                                                                                  | no     | no      | hardening                           | 1            | Internal              |
| `regression`                                                                                                                                                                                                                                        | no     | no      | validate                            | 1            | Internal              |
| `stylecheck`                                                                                                                                                                                                                                        | no     | no      | validate                            | 2            | Internal              |
| `install:agent`                                                                                                                                                                                                                                     | no     | no      | doctor msg                          | 13           | Public                |
| `install:global/project/both`                                                                                                                                                                                                                       | no     | no      | —                                   | 2 each       | **Public, defective** |
| `install:cline`                                                                                                                                                                                                                                     | no     | no      | detect-context                      | 5            | Public                |
| `faif`                                                                                                                                                                                                                                              | no     | no      | —                                   | 0            | Public via `bin`      |
| `verify`                                                                                                                                                                                                                                            | no     | no      | —                                   | 0            | Internal              |
| `verify:remediation`                                                                                                                                                                                                                                | no     | no      | —                                   | 0            | Internal              |
| `verify:confidence`                                                                                                                                                                                                                                 | no     | no      | —                                   | 0            | Internal              |
| `runtime:json`                                                                                                                                                                                                                                      | no     | no      | —                                   | 0            | Internal              |
| `agent:health`                                                                                                                                                                                                                                      | no     | no      | —                                   | 0            | Internal              |
| `agent:judge`                                                                                                                                                                                                                                       | no     | no      | —                                   | 0            | Internal              |
| `agent:rework`                                                                                                                                                                                                                                      | no     | no      | —                                   | 0            | Internal              |
| `context:quality`                                                                                                                                                                                                                                   | no     | no      | —                                   | 0            | Internal              |
| `coverage` / `:check` / `:html` / `:dev`                                                                                                                                                                                                            | no     | no      | validate, tests                     | 4/3/4/2      | Mixed                 |
| `evals:check` / `:run` / `:prune`                                                                                                                                                                                                                   | no     | no      | validate, evals:run                 | 5/6/1        | Public                |
| `onboard`, `adr`, `skillify`, `scenarioify`, `report-gap`, `context:detect`                                                                                                                                                                         | no     | no      | detect-context                      | 6/4/4/3/11/3 | Public                |
| 11 `:json` pairs                                                                                                                                                                                                                                    | no     | no      | —                                   | 1-2 each     | Internal              |
| `memory:*` (7), `learning:*` (3)                                                                                                                                                                                                                    | no     | no      | —                                   | 1-3 each     | Internal              |
| `evidence*` (4), `repro*` (3), `benchmark*` (4), `trace`, `replay`, `report`                                                                                                                                                                        | no     | no      | —                                   | 1-12 each    | Internal              |
| `impact*`, `risk*`, `conventions*`, `dependencies*`, `constraints*`, `self-review*`                                                                                                                                                                 | no     | no      | —                                   | 1-3 each     | Internal              |
| `agent:select`, `agent:host`, `agent:smoke`, `agent:registry`, `runtime:integrity`, `runtime:long-run`                                                                                                                                              | no     | no      | —                                   | 1-3 each     | Internal              |
| `test:e2e:real-agent`                                                                                                                                                                                                                               | no     | no      | —                                   | 6            | Public                |
| `test:examples`, `type-check:examples`                                                                                                                                                                                                              | no     | no      | —                                   | 4 each       | Internal              |
| `verify:judge`, `verify:loop`                                                                                                                                                                                                                       | no     | no      | —                                   | 4/2          | Public                |
| `experiment`, `replication`, `validation-intel`, `diagnostics`, `repo-intel`, `route-task`, `context:engine`, `context:metrics`, `resolve:versions`, `release`, `release:readiness`, `security:review-preflight`, `layer:audit`, `usage-sync-check` | no     | no      | —                                   | 1-6 each     | Internal/Public       |

### 5.2 Zero-reference scripts

**FACT:** 12 scripts appear in **no** workflow, **no** gate declaration, **no** doc and
**no** other script:

`agent:health`, `agent:judge`, `agent:rework`, `context:quality`, `evals:staleness`,
`faif`, `resources:check`, `runtime:json`, `verify`, `verify:confidence`,
`verify:remediation`, `install:global`.

**FINDING — and this is the important part:** zero external references does **not** mean
removable.

- `evals:staleness` — invoked by `validate` (`package.json:10`). Live.
- `resources:check` — invoked by `runtime-final-audit.js:13`. Live.
- `agent:judge` / `agent:rework` — required executor commands per the FAIF lifecycle
  (Judge/Rework stages in the `00-faif-runtime` contract). The dispatcher refuses unknown
  commands.
- `faif` — reachable as the `bin.faif` executable. It is public API through a different
  entry point; the npm script is the redundant one.
- `verify:remediation` — has **no file**; it is an inline expression over
  `scripts/remediation-plan.js`. It escapes the `health.js` integrity check, which is a
  genuine robustness gap.

**RECOMMENDATION:** treat zero-reference as a _documentation and discoverability_ signal,
not a deletion signal. The only justified removal from this list is the `faif` npm script,
because `bin.faif` already provides the same entrypoint.

### 5.3 Discoverability

- **5 commands** are what a newcomer needs: `validate`, `test`, `health`, `doctor`,
  `manifest`.
- **README** (lines 204-215) documents 10 commands in a "Tooling" table.
- **USAGE.md / USAGE.en.md** (line ~425) hold the full "Справочник npm-скриптов" table,
  kept in heading-parity by `usage-sync-check.js` (runs inside `validate`).
- The remaining ~100 scripts are expert/internal, documented mostly in `docs/*.md`.

**FINDING:** the docs are adequate. The audit finds no documentation gap that justifies
mass documentation work.

---

## 6. Performance measurements

### 6.1 Method

- `bash` builtin `time` (`TIMEFORMAT='%3R'`); decimal comma (RU locale) preserved.
- Same machine, same checkout (`99056e2`), same session, warm FS cache unless stated.
- Median of N runs. Cold-cache outliers called out explicitly.
- **No cross-machine or cross-environment comparison.** GitHub Actions runners were not
  benchmarked; only the structural cost of duplicated work is claimed.

### 6.2 Primary scenarios

| Scenario                        | N   | Result (s) | Samples / notes                    |
| ------------------------------- | --- | ---------- | ---------------------------------- |
| `npm test`                      | 1   | **174.94** | `duration_ms 174942`; 602/602 PASS |
| `npm run runtime:final-audit`   | 2   | **174.0**  | 7/7 PASS                           |
| `npm run validate`              | 3   | **2.74**   | 2.736 / 2.623 / 3.127              |
| `npm run validate:fast`         | 3   | **2.71**   | 2.708 / 2.393 / 2.812              |
| `npm run health`                | 2   | **1.06**   | 1.050 / 1.072                      |
| `npm run security:audit`        | 2   | **1.37**   | 16.881 cold / 1.373 warm           |
| `npm run architecture:audit`    | 1   | ~0.10      | —                                  |
| `npm run resources:check`       | 1   | ~0.05      | —                                  |
| `node scripts/count.js --check` | 1   | 0.138      | —                                  |
| `npm run large-repo:smoke`      | 1   | 1.71       | builds 1000 files in tmp           |
| `npm run layer:audit`           | 1   | 0.81       | —                                  |
| `npm run evals:check`           | 1   | 0.75       | —                                  |

### 6.3 Per-validator breakdown of `npm run validate`

Measured individually, warm cache:

| Validator        | s     | Validator                 | s          |
| ---------------- | ----- | ------------------------- | ---------- |
| `mdcheck.js`     | 0.189 | `usage-sync-check.js`     | 0.136      |
| `fmcheck.js`     | 0.139 | `refscheck.js . root`     | 0.135      |
| `yamlcheck.js`   | 0.140 | `coverage.js --check`     | 0.282      |
| `simcheck.js`    | 0.187 | `regression.js validate`  | 0.125      |
| `linkcheck.js`   | 0.189 | `dependency-guardrail.js` | 0.158      |
| `stylecheck.js`  | 0.187 | `evals-staleness.js`      | 0.142      |
| `evals-check.js` | 0.750 | **Sum**                   | **≈ 2.66** |

**FACT:** the sum of individual validators (2.66 s) equals the measured whole chain
(2.74 s). Orchestration overhead is ~0.08 s — negligible. The work is the validators.

**FACT:** `validate` 2.74 s vs `validate:fast` 2.71 s — **no measurable speedup**.

### 6.4 Where the time actually goes

| Bucket                                      | Time    | Share |
| ------------------------------------------- | ------- | ----- |
| `npm test`                                  | 174.9 s | ~96%  |
| `runtime:final-audit` (contains `npm test`) | 174.0 s | —     |
| all 14 validators combined                  | 2.66 s  | ~1.5% |
| `health` + `security` + `architecture`      | ~1.5 s  | ~1%   |

**FINDING:** the validators are **not** the bottleneck. Realising true parallelism in
`validate-parallel.js` has a ceiling of roughly **1.4 s** on a 175 s local check — under
1%. Performance work aimed at validators is not justified by measurement.

### 6.5 Duplicated work, quantified

**FACT:** in one CI job `run-tests.js` executes twice — `validate.yml:44` (`npm test`)
and `validate.yml:66` -> `runtime-final-audit.js:9`. Each execution measured at ~175 s.

Structural statement, not a runner claim:

```txt
duplicated run-tests.js time per CI job   ~ 175 s
CI matrix (node 22 + node 24)            ~ 350 s total duplicated
```

**UNKNOWN:** absolute GitHub Actions wall-clock. Not measurable from this environment.

### 6.6 `security:audit` cache sensitivity

**FACT:** 16.881 s cold vs 1.373 s warm — a 12x spread on identical code.
**FACT:** cause is `security-audit.js:13-20` — it walks the whole repository
(7245 text files) and regex-tests each. The cost is I/O-bound.
**FINDING:** on a fresh CI checkout this gate lands at the cold figure, and it is
reachable through 4 independent paths. Reducing the multiplicity reduces this cost
proportionally. No change to `security-audit.js` itself is justified by this audit.

---

## 7. Windows portability

**FACT:** this entire audit ran on Windows (MINGW64 bash, Node v24.18.0, npm 11.18.0).
Every number in section 6 is a Windows measurement.

### 7.1 What is already correct

| Mechanism                                      | Evidence                                                                                                                                                                                                                  |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| npm resolved shell-free                        | `scripts/package-manager.js`, used by `integration-suite.js:7-9` and `verification.js:46-49`. `integration-suite.js:3-4` names the reason: _"Windows cannot spawn `npm` (ENOENT) or `npm.cmd` (EINVAL without a shell)"_. |
| `.cmd` shim + shell patch                      | `examples/run-ci.js:22-27`.                                                                                                                                                                                               |
| Shell-free executable lookup                   | `agent-preflight.js:3-4`: _"no `where`, no `command -v`, no spawn, no shell"_.                                                                                                                                            |
| ComSpec assertion scoped to Windows            | commit `a2f2500` — "scope the ComSpec assertion to Windows in S7b".                                                                                                                                                       |
| CRLF normalised                                | `usage-sync-check.js:8`, `stylecheck.js`, `layer-audit.js:26`.                                                                                                                                                            |
| Fixtures use plain quotes                      | CHANGELOG 623-625 — POSIX-only escaping was a no-op on Windows.                                                                                                                                                           |
| `process.execPath` quoted when interpolated    | CHANGELOG 624-625.                                                                                                                                                                                                        |
| `ROOT` from `__dirname`, never `process.cwd()` | health, doctor, security, architecture, count, faif-cli all verified.                                                                                                                                                     |
| `FAIF_ROOT` override                           | `health.js:26-28`, lets fixtures point at a fixture.                                                                                                                                                                      |

**FINDING:** Windows support is deliberate and documented in the code, with the failure
modes named. This is a strength of the codebase, not a risk.

### 7.2 Findings

**W-1 [P0] — the install aliases are platform-independent but functionally wrong.**
`install-agent.js:147-155` needs `--global` / `--both` / `--scope=`; the npm scripts
supply none. A user following `README.md:170` runs
`npm run install:global -- cline --global`; the manual `--global` is what does the work.
Omit it and you get a per-project install with exit code 0 and no warning. A correctness
defect first; it merely _also_ affects Windows.

**W-2 [P2] — `.husky/pre-commit` needs a POSIX shell.** It is `#!/usr/bin/env sh` and runs
`npm run manifest` (**writes** `MANIFEST.json` + `README.md`), then `npm run validate`,
then `npm test`. On Windows this needs Git Bash or WSL; users with hooks disabled lose
the guard silently. Not a package.json defect, recorded for completeness.

**W-3 [P3] — `dev.js` builds a shell command string.** `dev.js:14-21` uses
`start "" "<url>"` / `open` / `xdg-open` via `exec()` (which implies a shell). The URL is
a fixed localhost constant, and `dev.js:43` confines serving to `docs/`. **Acceptable.**
Flagged only so a future change does not interpolate untrusted input here.

**W-4 [verified OK] — no `&&` / `||` / `;` portability defect.** Only one script chains
commands: `validate` (14 `&&` links, `package.json:10`). It runs through
`cmd.exe` on Windows, which supports `&&`. It passed in this audit. No
`rm -rf`, `chmod` or `/tmp/` literals in executed paths —
`large-repo-smoke.js:3` correctly uses `os.tmpdir()`.

**W-4a [fixed] — `evals:run` swallowed its own argument.** `evals:run` was
`node scripts/run-evals.js && node scripts/prune-evals-results.js`. npm appends
user arguments to the **end** of the command string, so `npm run evals:run --
EVAL-01` delivered `EVAL-01` to the pruner and the harness only printed the
catalogue — the documented way to start a run silently did nothing, and
`--score` never reached the harness either. The harness now owns the whole
flow (it applies retention itself, via `prune-evals-results.js`), and
`evals:run` names exactly one command. Regression:
`npm run evals:run passes its argument to the harness, not to a chained
command`.

**W-5 [P2] — `type-check:examples` has no Node entrypoint.**
`package.json:35` = `npm run type-check --prefix examples`. Works on Windows, but has no
`scripts/*.js` target, so it escapes `health.js:47` and the payload inventories. Same
class of gap as `verify:remediation`, lower severity because the target is a declared
script in a tracked package.

**UNKNOWN:** CI timing on `ubuntu-latest`; behaviour under WSL or on plain Git Bash.

---

## 8. Script classification

Every root script receives exactly one category. "Ref" is the reference count from
section 2.3.

### 8.1 Public API (5) — what a user or an agent should need

| Script     | Category | Ref | Evidence                                                                                                       |
| ---------- | -------- | --- | -------------------------------------------------------------------------------------------------------------- |
| `validate` | **KEEP** | 31  | CI step 1, husky pre-commit, PR template, 2 issue templates. Canonical gate.                                   |
| `test`     | **KEEP** | 2   | CI step 3, `release-gates-v1.json:8-11`, plus gates of `integration-suite` + `runtime-final-audit`. 602 tests. |
| `health`   | **KEEP** | 10  | CI step 4, PR template (`4/4 OK`), bug template.                                                               |
| `doctor`   | **KEEP** | 8   | `commands/doctor.md`, 4 adapter READMEs, routed by `faif-cli.js:12`.                                           |
| `manifest` | **KEEP** | 20  | CI step 11 depends on it, husky runs it first, `commands/write-markdown.md`.                                   |

### 8.2 CI / Audit gates (5)

| Script                | Category     | Ref | Evidence                                                                          |
| --------------------- | ------------ | --- | --------------------------------------------------------------------------------- |
| `security:audit`      | **KEEP**     | 3   | CI step 5, `release-gates-v1.json:22-25`, plus 3 aggregators.                     |
| `architecture:audit`  | **KEEP**     | 2   | CI step 6 + 3 aggregators.                                                        |
| `runtime:final-audit` | **KEEP**     | 2   | CI step 7, `docs/FINAL-RUNTIME-AUDIT.md`. 7/7 PASS measured.                      |
| `hardening:audit`     | **OPTIMIZE** | 0   | Blocking release gate (`release-gates-v1.json:18`) with **no CI step** — see 9.3. |
| `validate:fast`       | **OPTIMIZE** | 11  | Blocking release gate that lost 4 checks and delivers no speedup — see 9.2, 9.5.  |

### 8.3 Install / export (8)

| Script                | Category          | Ref | Evidence                                                                                              |
| --------------------- | ----------------- | --- | ----------------------------------------------------------------------------------------------------- |
| `install:agent`       | **KEEP**          | 13  | Canonical installer. `doctor.js:66,248` tells users to re-run it.                                     |
| `install:global`      | **OPTIMIZE (P0)** | 2   | Name not honoured — see 9.1.                                                                          |
| `install:project`     | **OPTIMIZE (P0)** | 2   | Byte-identical to `install:agent`; name adds nothing — see 9.1.                                       |
| `install:both`        | **OPTIMIZE (P0)** | 2   | Name not honoured — see 9.1.                                                                          |
| `install:cline`       | MERGE_CANDIDATE   | 5   | Strict subset of `install:agent -- cline`; 5 documented refs make removal a migration, not a cleanup. |
| `export:cline-skills` | **KEEP**          | 4   | Called by `install-agent.js:128`.                                                                     |
| `release`             | **KEEP**          | 7   | CONTRIBUTING, `docs/foundation/VERSIONING.md`.                                                        |
| `release:readiness`   | **KEEP**          | 2   | Reads `config/release-gates-v1.json`; operator-facing.                                                |

### 8.4 Internal orchestration (7)

| Script             | Category      | Ref | Evidence                                                    |
| ------------------ | ------------- | --- | ----------------------------------------------------------- |
| `resources:check`  | KEEP_INTERNAL | 0   | **0 external refs but live** — `runtime-final-audit.js:13`. |
| `integration`      | KEEP_INTERNAL | 1   | `hardening-audit.js:3`.                                     |
| `large-repo:smoke` | KEEP_INTERNAL | 1   | `hardening-audit.js:3`; 1000-file scan.                     |
| `regression`       | KEEP_INTERNAL | 1   | Invoked as `regression.js validate` by `validate`.          |
| `stylecheck`       | KEEP_INTERNAL | 2   | Invoked by `validate`.                                      |
| `usage-sync-check` | KEEP_INTERNAL | 1   | Invoked by `validate`.                                      |
| `agent:smoke`      | KEEP_INTERNAL | 2   | Adapter smoke, exercised by the adapter tests.              |

### 8.5 Repo-content tools (8)

| Script            | Category      | Ref | Evidence                                                        |
| ----------------- | ------------- | --- | --------------------------------------------------------------- |
| `coverage`        | KEEP_INTERNAL | 4   | Report mode; `--check` is the gate.                             |
| `coverage:check`  | KEEP_INTERNAL | 3   | Invoked by `validate` + `validate-parallel`.                    |
| `coverage:html`   | **KEEP**      | 4   | Produces the dashboard; README.                                 |
| `coverage:dev`    | **KEEP**      | 2   | USAGE; dev-only.                                                |
| `evals:check`     | **KEEP**      | 5   | README, `docs/evals/README.md`.                                 |
| `evals:staleness` | KEEP_INTERNAL | 0   | **0 external refs but live** — `validate` + CI `--strict` step. |
| `evals:run`       | **KEEP**      | 6   | README, USAGE, `docs/evals/README.md`.                          |
| `evals:prune`     | KEEP_INTERNAL | 1   | Chained inside `evals:run`.                                     |

### 8.6 Examples (2)

| Script                | Category        | Ref | Evidence                                                                                                                                                             |
| --------------------- | --------------- | --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `test:examples`       | KEEP_INTERNAL   | 4   | Superseded in CI by 3 explicit steps (validate.yml:78-93) with separate timeouts; the CI comment at :76-77 says the split is deliberate. Keep as the local one-shot. |
| `type-check:examples` | MERGE_CANDIDATE | 4   | The `tsc` half of `test:examples`; no Node entrypoint (W-5).                                                                                                         |

### 8.7 Diagnostics (1)

| Script        | Category | Ref | Evidence                                                                 |
| ------------- | -------- | --- | ------------------------------------------------------------------------ |
| `diagnostics` | **KEEP** | 5   | TROUBLESHOOTING, RELEASE-GUIDE, E2E-EXAMPLE; routed by `faif-cli.js:13`. |

### 8.8 Agent selection & readiness (5)

| Script            | Category        | Ref | Evidence                                                                |
| ----------------- | --------------- | --- | ----------------------------------------------------------------------- |
| `agent:preflight` | **KEEP**        | 3   | Blocking release gate, `config/release-gates-v1.json:27-31`.            |
| `agent:readiness` | **KEEP**        | 2   | `docs/REAL-AGENT-READINESS.md`; invoked by `runtime-final-audit.js:21`. |
| `agent:select`    | **KEEP**        | 3   | `docs/AGENT-ROUTING-P5.md`.                                             |
| `agent:registry`  | KEEP_INTERNAL   | 1   | TROUBLESHOOTING.                                                        |
| `agent:health`    | MERGE_CANDIDATE | 0   | Pure `--health` flag variant of `agent:registry`.                       |

### 8.9 Agent execution lifecycle (6)

| Script          | Category        | Ref | Evidence                                                                                                       |
| --------------- | --------------- | --- | -------------------------------------------------------------------------------------------------------------- |
| `agent:prepare` | **KEEP**        | 1   | `docs/FAIF-V2-CHANGES.md`; required by the `00-faif-runtime` contract.                                         |
| `agent:run`     | **KEEP**        | 1   | Same.                                                                                                          |
| `agent:verify`  | **KEEP**        | 1   | Same.                                                                                                          |
| `agent:judge`   | MERGE_CANDIDATE | 0   | **0 refs but required by the Judge stage** of the lifecycle contract. Route via `faif-cli`; **do not delete**. |
| `agent:rework`  | MERGE_CANDIDATE | 0   | **0 refs but required by the Rework stage.** Same.                                                             |
| `agent:host`    | KEEP_INTERNAL   | 1   | `docs/BENCHMARKING.md`; required by the `runtime-payload` CORE tier.                                           |

### 8.10 Verification & runtime (8)

| Script               | Category        | Ref | Evidence                                                          |
| -------------------- | --------------- | --- | ----------------------------------------------------------------- |
| `verify:judge`       | **KEEP**        | 4   | All 4 adapter READMEs.                                            |
| `verify:loop`        | **KEEP**        | 2   | USAGE.                                                            |
| `verify`             | MERGE_CANDIDATE | 0   | Human format; `verify:json` is the machine form.                  |
| `verify:json`        | KEEP_INTERNAL   | 2   | The FAIF completion-gate machine command.                         |
| `verify:confidence`  | MERGE_CANDIDATE | 0   | 0 refs.                                                           |
| `verify:remediation` | **OPTIMIZE**    | 0   | Inline `node -e`; no file; escapes `health.js` — see 9.7.         |
| `runtime`            | **KEEP**        | 5   | USAGE, BENCHMARKING; required by the `runtime-payload` CORE tier. |
| `runtime:json`       | MERGE_CANDIDATE | 0   | Redundant twin under 8.11.                                        |

### 8.11 Advisory base scripts + `:json` twins (11 pairs) — KEEP_INTERNAL

`impact`, `risk`, `conventions`, `dependencies:intel`, `constraints`, `self-review`,
`validation-intel`, `verify`, `coverage`, `runtime`, `agent:registry`, `benchmark:matrix`
— each with an explicit `--json` or `--check` twin.

**FACT:** a deliberate machine-readable surface, 1-3 refs each. **No merge recommended.**
Removing the twins would break the agent contract in `00-faif-runtime`, which specifies
`--json` output for the completion gate.

### 8.12 Evidence, reproducibility, benchmark (10)

| Script                      | Category        | Ref   | Evidence                                                                |
| --------------------------- | --------------- | ----- | ----------------------------------------------------------------------- |
| `evidence`                  | **KEEP**        | 12    | EVIDENCE-SCHEMA-P6, EVIDENCE-EXPORT-P6, EVIDENCE-BUNDLE.                |
| `evidence:export`           | **KEEP**        | 2     | Same.                                                                   |
| `evidence:events`           | KEEP_INTERNAL   | 1     | Event schema check.                                                     |
| `evidence:bundle`           | **KEEP**        | 2     | Same.                                                                   |
| `repro`                     | **KEEP**        | 2     | `docs/REPRODUCIBILITY-MANIFEST.md`.                                     |
| `repro:compare`             | **KEEP**        | 3     | `docs/REPRODUCIBILITY-P7.md`.                                           |
| `repro:audit`               | KEEP_INTERNAL   | 1     | Sub-step of the repro family.                                           |
| `benchmark`                 | **INVESTIGATE** | 3     | Name collides with `faif benchmark` -> `benchmark-matrix.js` — see 9.9. |
| `benchmark:taxonomy`        | KEEP_INTERNAL   | 1     | `docs/BENCHMARKING.md`.                                                 |
| `trace`, `replay`, `report` | KEEP_INTERNAL   | 2/1/2 | BENCHMARKING, E2E-EXAMPLE, EVIDENCE-BUNDLE.                             |

### 8.13 Context, routing, memory, learning (17)

| Script                                               | Category        | Ref      | Evidence                                                  |
| ---------------------------------------------------- | --------------- | -------- | --------------------------------------------------------- |
| `context:engine`                                     | **KEEP**        | 6        | 4 adapter READMEs + `docs/CONTEXT-ENGINE-V2.md`.          |
| `context:detect`                                     | **KEEP**        | 3        | README, USAGE; used by `onboard.js`.                      |
| `context:metrics`                                    | KEEP_INTERNAL   | 2        | `docs/CONTEXT-QUALITY-METRICS-D6.md`.                     |
| `context:quality`                                    | MERGE_CANDIDATE | 0        | 0 refs; already routed by `faif-cli.js:26`.               |
| `route-task`                                         | **KEEP**        | 1        | USAGE; public router entrypoint.                          |
| `repo-intel`                                         | **KEEP**        | 6        | 4 adapter READMEs + `docs/REPOSITORY-INTELLIGENCE-V2.md`. |
| `memory:init` / `:validate` / `:query`               | KEEP_INTERNAL   | 1 each   | Subcommand family.                                        |
| `memory:quality` / `:use` / `:decay` / `:invalidate` | KEEP_INTERNAL   | 1 each   | `docs/MEMORY-QUALITY-P4.md`.                              |
| `learning:analyze` / `:capture` / `:validate`        | KEEP_INTERNAL   | 2-3 each | `docs/DECISION-REGRESSION-LEARNING-V2-10.md`.             |
| `resolve:versions`                                   | KEEP_INTERNAL   | 2        | Required by `dependency-guardrail.js:32`.                 |
| `verify:dependencies`                                | **KEEP**        | 7        | `policies/dependencies/version-policy.md`.                |

### 8.14 Authoring, experiments, entrypoints (8)

| Script        | Category             | Ref | Evidence                                                                           |
| ------------- | -------------------- | --- | ---------------------------------------------------------------------------------- |
| `onboard`     | **KEEP**             | 6   | `commands/onboard.md`, README.                                                     |
| `adr`         | **KEEP**             | 4   | `docs/adr/README.md`, README.                                                      |
| `skillify`    | **KEEP**             | 4   | README, USAGE.                                                                     |
| `scenarioify` | **KEEP**             | 3   | README, USAGE.                                                                     |
| `report-gap`  | **KEEP**             | 11  | A9 feedback loop; `docs/gaps.md`, `commands/report-gap.md`.                        |
| `experiment`  | **KEEP**             | 3   | Dedicated V2-18/V2-19 docs.                                                        |
| `replication` | **KEEP**             | 3   | V2-21/V2-22 docs.                                                                  |
| `faif`        | **REMOVE_CANDIDATE** | 0   | Duplicates `bin.faif` (package.json:5-7). The **only** REMOVE_CANDIDATE — see 9.8. |

### 8.15 Supporting packages

| Package            | Script                                       | Category      | Evidence                                                     |
| ------------------ | -------------------------------------------- | ------------- | ------------------------------------------------------------ |
| examples           | `test`                                       | KEEP          | CI step with `CI: true`.                                     |
| examples           | `type-check`                                 | KEEP          | CI step.                                                     |
| benchmarks/fixture | `test`, `typecheck`, `lint`, `build`, `gate` | KEEP_INTERNAL | Driven by the benchmark harness, never by `npm run` at root. |

**Totals (root, 114):** KEEP 47 · KEEP_INTERNAL 39 · MERGE_CANDIDATE 13 ·
OPTIMIZE 7 · REMOVE_CANDIDATE 1 · INVESTIGATE 1.

---

## 9. Problems found

### 9.1 [P0] `install:global`, `install:project`, `install:both` do not implement their own name

**FACT.** `package.json:121-123`:

```json
"install:global":  "node scripts/install-agent.js",
"install:project": "node scripts/install-agent.js",
"install:both":    "node scripts/install-agent.js"
```

All three are byte-identical to `"install:agent"` (line 15).

**FACT.** `install-agent.js:147-162` is the only place scope is resolved:

```js
const wantsBoth = process.argv.includes('--both') || process.argv.includes('--scope=both');
const scopeArg  = process.argv.find(arg => arg.startsWith('--scope='));
...
if (scopeArg === '--scope=global') args.global = true;
```

With no flags the default is per-project.

**FACT.** The documentation compensates manually: `README.md:170`
`npm run install:global -- cline --global` · `README.md:171`
`npm run install:project -- cline --cwd=...` · `README.md:172`
`npm run install:both -- cline --cwd=... --both` ·
`docs/AGENT-INSTALLATION-CONTRACT.md:89,92,95` — the same three lines.

**FINDING.** The script name promises a scope the command does not deliver. The docs
append the correct flag by hand, so a reader following the docs is fine, and a reader who
trusts the name gets a per-project install with exit code 0 and no warning. This is the
clearest "wrong responsibility" in the script table: the name owns a decision the body
does not.

### 9.2 [P1] `validate:fast` lost 4 checks and is still the blocking release gate

**FACT.** `npm run validate` (`package.json:10`) runs 14 processes: mdcheck, fmcheck,
refscheck, yamlcheck, simcheck, linkcheck, stylecheck, coverage `--check`, count
`--check`, usage-sync-check, evals-check, evals-staleness, `regression.js validate`,
`dependency-guardrail.js`.

**FACT.** `validate-parallel.js:25-40` lists 10 — `VALIDATORS` (7): mdcheck, fmcheck,
yamlcheck, simcheck, linkcheck, evals-check, usage-sync-check; `SEQUENTIAL` (3):
refscheck, coverage `--check`, count `--check`.

**FACT.** Absent from `validate-parallel.js`: **`stylecheck`**, **`evals-staleness`**,
**`regression.js validate`**, **`dependency-guardrail.js`**.

**FACT.** `config/release-gates-v1.json:11-15` declares
`{ "id": "validation", "command": "npm run validate:fast", "blocking": true }`.

**FACT.** `integration-suite.js:10` gates on `[['test'],['validate:fast']]`, and
`hardening-audit.js:3` includes `integration-suite.js`.

**FACT.** The identical bug class was already fixed once. CHANGELOG 616-617: _"Fixed
`config/release-gates-v1.json`: the `hardening` gate ran `npm run validate:fast` instead
of `npm run hardening:audit`."_ `run-tests.js:3472-3476` carries that regression test.

**FACT.** No equivalent test exists for the `validation` gate's coverage.
`run-tests.js:3482-3483` asserts only the literal string `'npm run validate:fast'`.

**FINDING.** The release gate is currently **weaker than the local gate**. This is a
regression, not an optimisation, and it is the second occurrence of a bug class that
already carries a regression test one entry over.

### 9.3 [P1] `hardening:audit` is a blocking release gate that CI never runs

**FACT.** `config/release-gates-v1.json:16-20` declares
`{ "id": "hardening", "command": "npm run hardening:audit", "blocking": true }`.

**FACT.** `.github/workflows/validate.yml` has 11 steps and none invokes
`hardening:audit`; grep for `hardening` across `.github/` returns nothing.

**FACT.** `hardening-audit.js:3` gates on `security-audit.js`, `resource-limits.js`,
`architecture-audit.js`, `large-repo-smoke.js`, `integration-suite.js`.

**FINDING.** Only the first three run in CI, by another route. `large-repo:smoke`
(1.71 s, 1000-file scan) and `integration-suite` never execute in CI. The hardening gate
exists on paper — and `release:readiness` reports it AVAILABLE because it reads the
config, never the workflow.

### 9.4 [P1, measured] The 175 s test suite runs twice per CI job

**FACT.** `validate.yml:44` runs `npm test`.
**FACT.** `runtime-final-audit.js:9` runs `['tests', ['scripts/test/run-tests.js']]`.
**FACT.** `validate.yml:66` runs `npm run runtime:final-audit`.
**FACT.** Measured: `npm test` = 174.94 s; `runtime:final-audit` = 174.0 s.

**FINDING.** Step 7 re-does step 3, plus `security:audit` (step 5 -> gate 2) and
`architecture:audit` (step 6 -> gate 3). Largest actionable performance item in the audit:
**~175 s duplicated per job**, across a 2-entry matrix.

**Intentional part, to preserve.** The workflow comment at `validate.yml:61-63` requires
the final audit to stay runnable standalone by an operator as one command. That property
is worth keeping; the CI duplication is not required by it.

### 9.5 [P2] `validate-parallel.js` is not parallel

**FACT.** Line 64: `const parallelResults = VALIDATORS.map((v) => runValidator(v));`
and `runValidator` (lines 44-48) calls `spawnSync`, which blocks.

**FACT.** The header comment (lines 1-4) claims _"run independent validators
concurrently for speed … cutting wall-clock time on larger repos"_. Line 63 prints
`"── Parallel phase ──"`.

**FACT.** Measured: `validate` 2.74 s vs `validate:fast` 2.71 s. No speedup.

**FINDING.** The file's central claim is false. Either implement real concurrency
(`spawn` + completion counter) or rename it and drop the claim. Ceiling: real parallelism
would save at most ~1.4 s (6.4), so this is a **truthfulness** fix, not a performance
fix, and must not be sold as the latter.

### 9.6 [P2] Validator count is wrong in three places

| Location        | Claim                              | Actual                            |
| --------------- | ---------------------------------- | --------------------------------- |
| `README.md:206` | "9 content validators"             | 14 processes                      |
| `USAGE.md:430`  | "все 8 валидаторов одной командой" | 14 processes                      |
| `USAGE.md:431`  | "те же валидаторы параллельно"     | 10, a different set, not parallel |

**FINDING.** Three different wrong numbers. The load-bearing error is the third: the claim
that `validate:fast` is "the same validators" is what licenses treating a 10-validator
gate as equivalent to a 14-validator one.

### 9.7 [P2] `verify:remediation` escapes the script-integrity check

**FACT.** `package.json:101` is the only script with no `scripts/*.js` target — an inline
`node -e` expression over `scripts/remediation-plan.js`.

**FACT.** `health.js:47` matches `/node\s+scripts\/([\w/.-]+\.js)/`. A `node -e` command
does not match, so the entry is never validated to exist.

**FACT.** It requires three JSON documents passed through `process.argv`, fragile for
values containing quotes or non-ASCII text.

**FINDING.** Give it a real entrypoint file. That also enrols it in the `host-layer` /
`lite-host` / payload inventories, which it currently bypasses.

### 9.8 [P2] `faif` duplicates the `bin.faif` executable

**FACT.** `package.json:5-7` maps `bin.faif` to `./scripts/faif-cli.js`;
`package.json:98` maps `npm run faif` to the same file.
**FACT.** 0 references to `npm run faif` anywhere in the repository.
**FACT.** `faif-cli.js:5-7` documents `npm link` + `faif agent current` as supported.

**FINDING.** The only REMOVE_CANDIDATE in the audit. The justification is **not**
"0 references" — it is "an identical, better-documented entrypoint already exists, so the
npm script is a redundant second spelling".

### 9.9 [P3] `benchmark` name collision

**FACT.** `npm run benchmark` -> `scripts/benchmark.js` (single-run harness).
**FACT.** `faif-cli.js:16` routes `faif benchmark` -> `benchmark-matrix.js`
(repeated-run orchestration).

**FINDING.** One user-facing word, two different tools depending on entry point. Left as
INVESTIGATE because both are legitimate and the resolution is a naming policy decision,
not a bug.

### 9.10 [P3] 58 unwired modules and 18 alias groups — healthy, not a problem

**FACT.** 85 of 143 `scripts/*.js` are npm entrypoints; 58 are `require`-only modules.
**FACT.** 18 alias groups collapse 114 names onto 85 targets.

**FINDING.** Both numbers are appropriate for this project scope. Only the install group
(9.1) and its two specific entries are actionable.

### 9.11 Latent recursion (not a current defect)

**FACT.** `security-review-preflight.js:20` -> `hardening-audit.js:3` ->
`integration-suite.js:10` -> `npm test`. The cycle closes at `run-tests.js:2966`, which
asserts on the **source text** of `security-review-preflight.js` and never executes it.

**FINDING.** No unbounded recursion today. The cycle is latent: if line 2966 were changed
to _execute_ the preflight, it would recurse into `npm test` indefinitely. Worth a source
comment; not a bug to fix now.

### 9.12 Explicitly not problems

- **`health` / `validate` / `test` / `doctor` / `manifest`** are each used 10-31 times.
  The core surface is not over-built.
- **`fmcheck` / `linkcheck` / `simcheck` / `yamlcheck` have no npm script.** Correct:
  sub-validators driven by `validate` and `validate-parallel`.
- **58 module files without an npm script.** Correct: that is library code.
- **`evals:staleness` / `resources:check` show 0 external refs.** Both invoked internally
  (`validate` and `runtime-final-audit.js:13`). Live.
- **Defence-in-depth duplication** (CI `--strict` staleness; `npm test` re-running
  validators while asserting on their stdout; `live-lock-safety` as a static source
  assertion) is intentional — see 4.4.
- **40 benchmark-arm `package.json` files** under `.faif/` are generated, gitignored.

---

## 10. Prioritised findings

| P      | Finding                                  | Current behaviour                                          | Proposed change                                                                                                                                              | Benefit                                                 | Risk                                                                                                                                                     |
| ------ | ---------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **P0** | 9.1 install aliases lie                  | 3 names, identical bare command, wrong scope               | `install:global` -> `--global`; `install:both` -> `--both`; re-scope or drop `install:project`                                                               | Public command stops misrepresenting its effect         | Low: docs already append the flag, so the documented path is unchanged. Breaks only users who omitted it — and for them the current behaviour is the bug |
| **P1** | 9.2 `validate:fast` lost 4 checks        | 10 validators, 4 absent, used as the blocking release gate | Add `stylecheck`, `evals-staleness`, `regression validate`, `dependency-guardrail` to `validate-parallel.js`; add a regression test like `run-tests.js:3472` | Restores release-gate parity with `npm run validate`    | Low: each added validator is already green in `validate`; runtime cost +~0.6 s                                                                           |
| **P1** | 9.3 `hardening:audit` not in CI          | Blocking gate, zero CI execution                           | Add a CI step, or move the two unique gates into the visible pipeline                                                                                        | `large-repo:smoke` and `integration-suite` actually run | +1.71 s, plus +175 s if `integration` is included. Prefer adding only `large-repo:smoke`                                                                 |
| **P1** | 9.4 test suite runs twice                | `npm test` + `runtime:final-audit` both run 602 tests      | Give `runtime-final-audit.js` a `--skip-tests` flag and pass it from CI step 7                                                                               | **~175 s per job, ~350 s across the matrix**            | Coverage unchanged only if final-audit is the surviving run. Standalone `npm run runtime:final-audit` must still run tests by default                    |
| **P2** | 9.5 `validate-parallel.js` is sequential | `spawnSync` in `.map()`, claims concurrency                | Either real `spawn` concurrency, or rename and drop the speed claim                                                                                          | Truthfulness                                            | Low either way. Real parallelism saves <=1.4 s — renaming is the cheaper honest fix                                                                      |
| **P2** | 9.6 wrong validator counts               | 9 / 8 / "the same"                                         | State 14 and 10, and say explicitly that `:fast` is a subset                                                                                                 | Docs match reality                                      | None. `USAGE.md`/`USAGE.en.md` heading parity is enforced by `usage-sync-check.js`, so both must be edited in the same commit                            |
| **P2** | 9.7 `verify:remediation` inline          | `node -e`, no file, escapes `health.js`                    | Extract to `scripts/verify-remediation.js`                                                                                                                   | Entry becomes health-checked and testable               | Low. `host-layer.test.js` / `lite-host.test.js` inventory lists may need the new filename — a test change, out of scope for Conservative                 |
| **P2** | 9.8 `faif` npm script                    | Second spelling of `bin.faif`                              | Delete the npm script; keep `bin.faif`                                                                                                                       | One entrypoint instead of two                           | Very low. `bin.faif` is the documented path (`faif-cli.js:5-7`)                                                                                          |
| **P3** | 9.9 `benchmark` collision                | Two tools behind one word                                  | Route `faif benchmark` to the same file as `npm run benchmark`                                                                                               | Removes a trap                                          | Low, but a naming-policy decision, not a defect fix                                                                                                      |
| **P3** | 9.10 alias groups                        | 114 names -> 85 targets                                    | None                                                                                                                                                         | —                                                       | None. Recorded so it is not mistaken for a problem                                                                                                       |
| **P3** | 9.11 latent recursion                    | Closed only by a static source assertion                   | Add a comment at `run-tests.js:2966`                                                                                                                         | Prevents a future trap                                  | None                                                                                                                                                     |

### 10.1 Aggregate impact — stated without invented percentages

| Dimension            | Conservative (P0+P1 only)                                                                 | Structural (all of A + B)                                                    |
| -------------------- | ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| CI wall-clock        | removes ~175 s of duplicated test execution per job; adds ~0.6 s to `validate:fast`       | same, plus CI restructure                                                    |
| Local check          | unchanged; `npm test` remains 175 s                                                       | could drop to ~180 s aggregate if validators run once inside an orchestrator |
| Public commands      | 114 -> 113 (drop `faif`), or 111 (also drop `install:project`)                            | 5 public + `faif <route>` for the rest                                       |
| Coverage risk        | **net positive** — 4 validators restored to the release gate, 2 gates start running in CI | higher; requires synchronised test updates                                   |
| Breaking-change risk | low, install aliases only                                                                 | moderate — renames touch docs, adapters, tests                               |
| Files touched        | 7                                                                                         | 7 + 5 test files + adapter READMEs                                           |

**Explicitly not claimed:** any percentage improvement. The only measured numbers this
audit can defend are the ~175 s of duplicated `run-tests.js` execution and the ~1.4 s
ceiling for validator parallelism.

---

## 11. Option A — Conservative proposal

**Principle:** fix defects that are provably wrong, change no public contract that
working users depend on, touch no test.

### 11.1 Files to change

| File                             | Change                                                                                                                                    |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `package.json`                   | 3 lines: `install:global` -> `... install-agent.js --global`; `install:both` -> `... --both`; `install:project` -> unchanged (or removed) |
| `scripts/validate-parallel.js`   | Add the 4 missing validators; correct the header comment and the `"Parallel phase"` heading if concurrency is not implemented             |
| `scripts/runtime-final-audit.js` | Accept `--skip-tests`; default unchanged                                                                                                  |
| `.github/workflows/validate.yml` | Step 7 passes `--skip-tests`; optionally add a `large-repo:smoke` step                                                                    |
| `README.md`                      | Line 206 validator count; lines 170-172 (flags become redundant once fixed)                                                               |
| `USAGE.md` / `USAGE.en.md`       | Lines 430-431 counts and the "same validators" claim (**both in one commit** — `usage-sync-check.js` enforces heading parity)             |
| `CHANGELOG.md`                   | Record the P0 fix as a behaviour change                                                                                                   |

### 11.2 Expected result

- `npm run install:global -- cline` performs a global install, as its name says.
- `validate:fast` and `validate` cover the same 14 validators; the release gate is no
  longer weaker than the local gate.
- CI executes the 602-test suite once per job instead of twice.
- All documented numbers match reality.

### 11.3 Risks

| Risk                                                | Severity   | Mitigation                                                                                                                  |
| --------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------- |
| A user relied on `install:global` being per-project | Low        | The documented invocation already appends `--global`, so documented behaviour is unchanged. Record as BREAKING in CHANGELOG |
| `validate:fast` slows by ~0.6 s                     | Negligible | Correctness outweighs 0.6 s on a 175 s pipeline                                                                             |
| `--skip-tests` hides a real CI failure              | Medium     | Keep the flag opt-in; run it in exactly one of step 3 or step 7, never both                                                 |
| Editing `USAGE.md` without `USAGE.en.md`            | Medium     | `usage-sync-check.js` fails `validate`; edit both in one commit                                                             |

### 11.4 Regression tests required

- The existing suite must stay 602/602. It already asserts
  `pkg.scripts["runtime:final-audit"]` (`run-tests.js:3521`) and the release-gate command
  strings (`run-tests.js:3481-3483`), so **any change to those strings breaks a test by
  design** — the desired behaviour, not a problem to work around.
- New assertion recommended: the `validation` gate's validator set equals
  `npm run validate`'s set. This is the test whose absence allowed 9.2.

### 11.5 Impact on users and agents

- **Users:** one command stops lying; one gate gets stricter. No documented invocation
  changes meaning.
- **Cline / Copilot / other agents:** unaffected. `install:*`, `validate*`, `test` and
  `health` are the commands agents invoke, and no name changes.

---

## 12. Option B — Structural proposal

**Principle:** one source of truth for the gate list, a genuinely small public surface,
real concurrency where claimed.

### 12.1 Shape

**Public (5):** `test`, `validate`, `health`, `doctor`, `manifest`.
**Everything else:** `faif <route>` — 21 routes already exist in `faif-cli.js`.
**Internal:** the 58 modules, unchanged.

### 12.2 Central gate registry

New `config/gates-v2.json` as the single list of gate definitions
`{ id, script, args, blocking, owner }`, consumed by:

| Consumer                       | Effect                                                               |
| ------------------------------ | -------------------------------------------------------------------- |
| `validate-parallel.js`         | Builds its validator list from the registry — closes 9.2 permanently |
| `validate`                     | Derives the `&&` chain from the same registry                        |
| `runtime-final-audit.js`       | Selects gates by id; `--skip-tests` becomes `--only=...`             |
| `hardening-audit.js`           | Same selection mechanism                                             |
| `config/release-gates-v1.json` | Points at gate ids, not command strings                              |
| `validate.yml`                 | Same                                                                 |

**Result:** the bug class behind 9.2 and 9.3 becomes structurally impossible, because a
gate can no longer drift between "what the release config claims" and "what CI runs".

### 12.3 Real concurrency

Replace `spawnSync` with `spawn` plus a completion counter. Honest ceiling: **~1.4 s**
(6.4). Recommend shipping only together with the registry, so the speed claim becomes
true by construction rather than by a second independent edit.

### 12.4 Files to change

All of 11.1, plus:

- `config/gates-v2.json` (new)
- `scripts/gates.js` (new — registry reader)
- `scripts/validate-parallel.js` (registry-driven, real `spawn`)
- `scripts/validate.js` (new — replaces the 14-way `&&` string)
- `scripts/runtime-final-audit.js`, `hardening-audit.js`, `integration-suite.js`
- `scripts/faif-cli.js` (extra routes)
- **Test files (5):** `run-tests.js:3481-3483, 3521-3523`, `host-layer.test.js:264-273`,
  `lite-host.test.js:36-40`, `evidence-cohort.test.js:37-39`,
  `runtime-payload-boundary.test.js`
- `README.md`, `USAGE.md`, `USAGE.en.md`, all `adapters/*/README.md`

### 12.5 Risks

| Risk                                           | Severity | Note                                                                                                |
| ---------------------------------------------- | -------- | --------------------------------------------------------------------------------------------------- |
| Breaking agents that invoke `npm run <script>` | **High** | A host bootstrap referencing a missing script degrades silently. Keep aliases for one minor version |
| 5 test files encode script names as strings    | High     | They fail loudly — good — but each is a coordinated edit                                            |
| Registry adds an indirection layer             | Medium   | Justified only if it actually prevents recurrence; otherwise it is ceremony                         |
| Concurrency on Windows                         | Medium   | `spawn` without `shell` works for `process.execPath`; verify no validator needs a shell             |

### 12.6 Impact on users and agents

- **Users:** net simplification, but a real migration — `npm run X` -> `faif X` for
  ~100 commands.
- **Cline / Copilot:** the highest-risk item in either option. Host bootstrups reference
  scripts by name; a rename here degrades an installed host quietly. `doctor.js` would
  catch it, but only if the user runs doctor.

---

## 13. Test strategy

### 13.1 Current state (measured during this audit)

| Gate                                | Result                                                                                                 |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `npm test`                          | **602/602 PASS**, 0 fail, 174.94 s                                                                     |
| `npm run runtime:final-audit`       | **7/7 PASS** — tests, security, architecture, validation, resources, agent-readiness, live-lock-safety |
| `npm run validate`                  | PASS (14 processes)                                                                                    |
| `npm run validate:fast`             | PASS (10 validators)                                                                                   |
| `npm run health`                    | PASS                                                                                                   |
| Working tree after all of the above | clean                                                                                                  |

### 13.2 Tests that constrain any change to the script table

**FACT — these encode script names as string literals and will fail if a name changes:**

| Location                                | Assertion                                                                                  |
| --------------------------------------- | ------------------------------------------------------------------------------------------ |
| `run-tests.js:3521`                     | `pkg.scripts["runtime:final-audit"] === "node scripts/runtime-final-audit.js"`             |
| `run-tests.js:3531`                     | `pkg.scripts["security:review-preflight"] === "node scripts/security-review-preflight.js"` |
| `run-tests.js:3481-3483`                | release-gate commands: `npm test`, `npm run validate:fast`, `npm run hardening:audit`      |
| `host-layer.test.js:264-273`            | 33 measurement-tooling filenames must exist; core must not depend on them                  |
| `lite-host.test.js:36-40`               | 18 tooling files must not ship in a lite host                                              |
| `evidence-cohort.test.js:37-39`         | evidence script inventory                                                                  |
| `runtime-payload-boundary.test.js`      | payload tier boundary                                                                      |
| `health.js:41-56` (runtime, not a test) | every `node scripts/X.js` in package.json must exist on disk                               |

**FINDING:** the naming contract is well defended. Option A keeps every one of these
assertions true. Option B deliberately breaks several and must update them in the same
commit.

### 13.3 Missing coverage — the gap that let 9.2 through

**FACT:** no test asserts that the `validation` release gate covers the same validators
as `npm run validate`. `run-tests.js:3482-3483` checks only the command string.

**RECOMMENDATION — do this first, under either option:** add a test that parses both
`validate-parallel.js`'s validator list and `package.json`'s `validate` chain, and asserts
that every validator in `validate` appears in the release-gate set. This single test
would have caught 9.2 and prevents its recurrence.

### 13.4 Verification sequence for any implementation

1. `npm run manifest` — only if content files changed.
2. `npm run validate` — must stay green.
3. `npm test` — 602/602 (452 with the new test).
4. `npm run health` — must stay green.
5. `npm run runtime:final-audit` — 7/7.
6. `npm run hardening:audit` — only meaningful once 9.3 is fixed.
7. `git diff --check` and `git status` — tree clean apart from intended changes.

### 13.5 Note on this document itself

**FACT:** `docs/` is a counted layer. `count.js:20` lists it in `LAYERS`;
`MANIFEST.json` records `docs: 159`; `README.md:239` records `159 files`.

**Consequence:** adding this file raises the count to 160, which makes `count.js --check`
fail — and that check runs inside `npm run validate`, inside `npm run health`, and in CI
step 11. `npm run manifest` is therefore mandatory after writing this document, and it
also updates `README.md`. That is a docs-layer resync, not a runtime or `package.json`
change.

---

## 14. Final recommendations

1. **Adopt Option A.** It removes every provable defect in this audit, takes the largest
   measured win (~175 s of duplicated test execution per CI job), and requires no test
   changes. Option B's extra structural value is real but small relative to its cost: it
   breaks five test files, renames ~100 commands that host bootstraps reference, and buys
   at most ~1.4 s of validator speedup.

2. **Order the work by defect class, not by convenience:**
   1. the regression test from 13.3 (closes 9.2 permanently),
   2. the P0 install-alias fix (9.1),
   3. the four validators restored to `validate:fast` (9.2),
   4. `hardening:audit` into CI (9.3),
   5. `--skip-tests` for CI step 7 (9.4),
   6. the documentation corrections (9.6).

3. **Do not optimise the validators for speed.** Measurement says `validate` is 2.74 s of
   a 178 s local check. Renaming `validate-parallel.js` to match what it actually does is
   worth more than making it genuinely parallel.

4. **Do not delete anything on the basis of "0 references".** Of 12 zero-reference
   scripts, 2 are actively invoked internally, 2 are required by the lifecycle contract, 1
   is public API via `bin`, and 1 has a real file the integrity check cannot see. Only
   `faif` has a genuinely redundant alternative.

5. **Keep the duplication that buys an independent guarantee.** The `--strict` staleness
   step, `npm test` asserting on validator _output_ rather than exit code, and
   `live-lock-safety` as a static invariant are three distinct guarantees. Collapsing them
   would trade real assurance for a tidy table.

6. **Re-run this audit after Option A lands.** The classification in section 8 is
   evidence-based; once 9.1-9.4 are fixed the OPTIMIZE rows become KEEP and the counts
   change. This document should not be treated as a one-time artefact.

### 14.1 Explicit unknowns

| Item                                                               | Why unresolved                                      |
| ------------------------------------------------------------------ | --------------------------------------------------- |
| GitHub Actions absolute wall-clock                                 | Not measurable from a local Windows checkout        |
| `ubuntu-latest` filesystem behaviour for `security:audit`          | The 16.9 s cold measurement is Windows-specific     |
| Behaviour under WSL / plain Git Bash                               | Not exercised in this audit                         |
| Whether the 40 benchmark arms under `.faif/` ever need npm scripts | Generated artefacts; out of the supported surface   |
| Real usage frequency of the ~100 internal scripts                  | Static reference counting is a proxy, not telemetry |
