# FAIF Architecture & Runtime Audit v3

> **Status: HISTORICAL SNAPSHOT** — describes state at commit `99056e2` (v1.5.1), audit date 2026-09-24. Baseline was an extracted archive, not the live repository. For current guidance see `./archive/ARCHITECTURE-FULL-AUDIT.md` and the code itself.

**Audit type:** architecture / runtime / complexity / coverage review  
**Baseline:** `Frontend-AI-Framework-main(3).zip`  
**Repository version:** `1.5.1`  
**Audit date:** 2026-09-24  
**Status:** completed; diagnostic only, no runtime behavior changes

## 1. Executive summary

FAIF is currently a structurally healthy, deterministic framework for routing frontend coding-agent work into a large knowledge catalog and then verifying the resulting
implementation.

The primary architectural risk is no longer missing infrastructure. It is **system complexity and evidence imbalance**:

1. The core execution path is relatively clear: repository intelligence → task routing → context selection → agent handoff → verification → judge/rework.
2. A large advisory/research layer is also attached to the runtime: impact, risk, constraints, self-review, learning, regression, evidence, experiments, replication and
   validation intelligence.
3. The advisory layer is not orphaned; existing tests and runtime imports demonstrate that it is intentionally integrated. The concern is therefore not deletion by
   default, but **runtime criticality and cost discipline**.
4. The knowledge catalog is much larger than the executable example surface. This makes real-world effectiveness harder to demonstrate than structural completeness.
5. Current deterministic gates are strong, but they do not yet measure the central product question: **does FAIF materially improve coding-agent outcomes compared with an
   equivalent agent without FAIF?**

### Main conclusion

Do not add another intelligence subsystem before completing executable scenario coverage and end-to-end outcome measurement. The next architectural work should reduce
uncertainty about value, not increase feature count.

---

## 2. Audit scope and evidence

The audit inspected:

- `package.json` and npm command surface;
- `scripts/runtime.js` and execution-oriented scripts;
- repository-intelligence and context-engine paths;
- routing configuration and persona/skill/playbook coverage;
- `docs/archive/advisory-layer-audit.md`;
- `docs/FAIF-V2-AUDIT.md`;
- `docs/IMPROVEMENT-PLAN.md`;
- examples and executable example infrastructure;
- validation, coverage, count and health gates;
- current automated test suite.

Validation executed against the extracted archive:

```text
npm test
  159 passed / 159 total

npm run validate
  PASS

npm run coverage -- --check
  PASS

node scripts/count.js --check
  PASS

node scripts/layer-audit.js
  PASS — 0 cross-layer similarity candidates >= 0.72

node scripts/health.js
  PASS — 3 checks, 2 skipped because the archive is not a git checkout
```

The archive is not a git working tree, so tag-at-HEAD and git-artifact health checks cannot be evaluated from this copy. This is an environment limitation, not a
repository failure.

---

## 3. System map

### 3.1 Core path

```text
Task
  ↓
Repository Intelligence
  ↓
Task Router
  ↓
Context Engine
  ↓
Persona + Rules + Skills + Standards
  ↓
Agent implementation handoff
  ↓
Deterministic Verification
  ↓
LLM Judge / Rework
  ↓
Learning / Memory
```

### 3.2 Extended advisory path

```text
Task / implementation
       ↓
impact
risk
constraints
self-review
       ↓
validation intelligence
       ↓
evidence / experiments / regression / replication
       ↓
learning / archive / retention
```

The second path is valuable as a project-evaluation and learning system, but it should remain conceptually separate from the minimum path required to implement and verify
an ordinary frontend task.

---

## 4. Layer classification

| Layer                                     | Primary responsibility                                            |                                            Runtime criticality | Current disposition                            |
| ----------------------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------: | ---------------------------------------------- |
| Repository Intelligence                   | Detect framework, language, tooling, architecture and conventions |                                                           High | **Keep**                                       |
| Task Router                               | Classify task and select bounded triggers/persona/skills          |                                                           High | **Keep**                                       |
| Context Engine                            | Produce explainable, bounded context                              |                                                           High | **Keep**                                       |
| Knowledge catalog                         | Rules, skills, standards, policies, templates, snippets           |                                                           High | **Keep**                                       |
| Agent adapters                            | Integrate FAIF with external coding agents                        |                                                           High | **Keep**                                       |
| Verification                              | Deterministic implementation checks                               |                                                       Critical | **Keep / strengthen**                          |
| Judge / Rework                            | Semantic review and corrective loop                               |                                                           High | **Keep**                                       |
| Project Memory                            | Durable project-specific facts and lessons                        |                                                         Medium | **Keep, tightly scoped**                       |
| Impact / Risk / Constraints / Self-review | Advisory task intelligence                                        |                                                         Medium | **Keep, measure value**                        |
| Regression / Learning                     | Capture and reuse failure knowledge                               |                                                         Medium | **Keep, isolate from hot path where possible** |
| Evidence / Experiment / Replication       | Research and validation intelligence                              | Low-to-medium for ordinary coding; high for research workflows | **Keep, isolate as optional evaluation layer** |
| Examples                                  | Demonstrate actual end-to-end behavior                            |                                   High for product credibility | **Expand**                                     |
| Documentation                             | Human/agent operational contract                                  |                                                           High | **Keep, reduce drift**                         |

No component is recommended for deletion solely from this audit. The repository already contains direct tests and runtime dependencies for the major advisory modules.

---

## 5. Finding A — Core runtime is coherent

### Evidence

`runtime.js` composes the following major responsibilities:

- verification;
- judge;
- impact;
- risk;
- constraints;
- self-review;
- learning;
- regression;
- validation intelligence;
- evidence;
- experiments;
- replication.

Repository intelligence and context selection are implemented as explicit scripts rather than being left entirely to model interpretation.

### Assessment

The core abstraction is sound:

> FAIF prepares context and verification; the external agent performs the source-code mutation.

This preserves agent-agnostic behavior and avoids turning FAIF into another coding model.

### Decision

**KEEP.** Do not redesign the core execution contract until end-to-end measurements show a concrete problem.

---

## 6. Finding B — Advisory/research layer is the main complexity hotspot

The previous C1 audit identified 25 advisory-cohort modules and 796 lines, with 71 historical npm entries before dispatcher consolidation. The current repository has
consolidated these into dispatchers such as:

```text
scripts/experiment.js
scripts/evidence.js
scripts/replication.js
scripts/validation-intel.js
scripts/regression.js
```

This was a successful surface simplification. However, consolidation of files/commands does **not** make the underlying conceptual complexity disappear.

### Architectural implication

The correct question is no longer:

> Which advisory files can be deleted?

It is:

> Which advisory computations must execute on every task, and which should be opt-in, sampled, asynchronous, or evaluation-only?

### Decision

**KEEP THE CAPABILITIES; DECOUPLE THE HOT PATH WHERE PRACTICAL.**

A future refactor should preserve APIs and tests while allowing the ordinary path to execute only the minimum required intelligence.

---

## 7. Finding C — Evidence/research subsystem should be treated as a separate plane

The project contains a substantial chain for:

```text
provenance
→ counterfactual validation
→ reconciliation
→ quality gates
→ experiments
→ statistical outcomes
→ reproducibility
→ replication
→ retention
→ archive integrity
```

This is useful for answering questions about whether a framework change actually improved outcomes. It is not inherently required to implement a single React component or
fix a form bug.

### Risk

If this chain becomes mandatory for every runtime task, the framework may optimize its own measurement machinery more than it optimizes developer throughput.

### Decision

**MOVE CONCEPTUALLY, NOT PHYSICALLY:** treat evidence/experiment/replication as an **Evaluation Plane** with explicit entry points from runtime, rather than assuming it
is part of every task's minimum execution path.

Suggested model:

```text
                FAIF Runtime Plane
Task → Route → Context → Agent → Verify → Rework
                         │
                         └──── optional evidence event
                                      ↓
                             Evaluation Plane
                         experiments / regression /
                         evidence / replication
```

No immediate code move is required for this audit.

---

## 8. Finding D — Knowledge coverage is structurally strong but empirically under-demonstrated

Current coverage reports show:

```text
Skills:    161/161 reachable
Playbooks: 30/30 reachable
Personas:  17/18 reachable
```

The single non-routable persona is intentionally marked as explicit-invocation-only:

```text
figma-implementation-specialist
```

This is not currently classified as a defect, but the coverage contract should represent this as an explicit mode rather than an apparent orphan.

### Important imbalance

The repository has a large knowledge catalog, while the example set has fewer fully executable scenarios. Therefore:

```text
catalog completeness > demonstrated task coverage
```

### Decision

**EXPAND EXAMPLES.** Prioritize executable end-to-end scenarios over additional catalog entries.

---

## 9. Finding E — The project lacks the most important comparative metric

Current gates prove that the framework itself is internally consistent. They do not yet establish causal product value.

The key experiment is:

```text
Same task
Same repository
Same base agent/model

A: agent without FAIF
B: agent with FAIF

Compare:
- task completion
- test pass rate
- type errors
- lint failures
- changed-file count
- verification iterations
- context size
- time / token cost
- regression rate
```

The framework already contains evidence and experiment infrastructure that can eventually support this measurement. What is missing is a compact, repeatable benchmark
suite built around real frontend tasks.

### Decision

**ADD BENCHMARKING BEFORE ADDING MORE INTELLIGENCE.**

---

## 10. Finding F — Context Engine has a useful foundation but should stay explainable

The current context engine explicitly records:

- selected references;
- reasons for selection;
- repository facts;
- task signals;
- route information;
- context budgets.

This is a strong design choice because a human can inspect why a rule or skill was selected.

### Risk

The engine currently combines repository-derived facts with task-sensitive lexical heuristics. As the catalog grows, selection quality can degrade through false positives
or overlapping domain signals.

### Decision

**KEEP AND TEST.** Add scenario-level assertions for route quality rather than adding more routing heuristics without evidence.

---

## 11. Finding G — Documentation drift remains a concrete maintenance risk

The package contract declares:

```json
"engines": {
  "node": ">=22.13.0"
}
```

The audit also identified older documentation/context references that describe Node 18 as the baseline. This did not break current validation because the existing gates
do not treat that documentation as a version source.

### Decision

**FIX DOCUMENTATION DRIFT.** `package.json` should remain the authoritative runtime requirement, and generated or checked documentation should derive from it where
practical.

This is a small issue but a useful indicator of the broader problem: a large documentation surface creates more opportunities for stale claims.

---

## 12. Finding H — npm surface has improved, but command architecture should remain grouped

The C1 dispatcher consolidation reduced the command surface for the advisory cohort substantially. The current package exposes 67 npm scripts, including grouped commands
such as:

```text
experiment
 evidence
replication
validation-intel
regression
```

This is preferable to maintaining one npm command for every internal module.

### Decision

**KEEP DISPATCHER PATTERN.** New subsystems should not introduce a large set of top-level npm commands unless they are genuinely user-facing workflows.

Internal functions should normally be called through module APIs or dispatcher subcommands.

---

## 13. Finding I — Current automated safety net is strong

The current archive passes:

```text
159/159 tests
validate: PASS
coverage: PASS
count: PASS
layer-audit: PASS
health: PASS with git-dependent checks skipped
```

This means the audit should not trigger a broad refactor merely for architectural cleanliness.

### Decision

**NO MASS REWRITE.** Use incremental changes with the existing validation suite as the regression barrier.

---

## 14. Complexity budget proposal

Future additions should be evaluated against four budgets.

### Runtime budget

Does the feature execute on every task?

If yes, it needs a measurable benefit and a bounded cost.

### Context budget

Does the feature add knowledge to the agent context?

If yes, it should have a measurable routing reason and should not duplicate existing context.

### Command-surface budget

Does the feature add a new top-level npm command?

If yes, prefer a dispatcher/subcommand unless the command is a genuine user-facing workflow.

### Evidence budget

Does the feature add a new evidence/experiment concept?

If yes, define what decision the evidence enables. Do not add telemetry or evidence solely because it is technically possible.

---

## 15. Keep / Simplify / Move / Remove matrix

| Area                        | Action                                    | Rationale                                                       |
| --------------------------- | ----------------------------------------- | --------------------------------------------------------------- |
| Repository Intelligence     | **Keep**                                  | Core input to deterministic routing                             |
| Task Router                 | **Keep**                                  | Central context-selection mechanism                             |
| Context Engine              | **Keep**                                  | Core value proposition; explainable selection                   |
| Rules / Skills / Standards  | **Keep**                                  | Primary knowledge layer                                         |
| Personas                    | **Keep**                                  | Stable execution profiles                                       |
| Playbooks                   | **Keep**                                  | Scenario-level guidance; avoid default loading                  |
| Adapters                    | **Keep**                                  | Agent portability                                               |
| Verification                | **Strengthen**                            | Deterministic truth boundary                                    |
| Judge / Rework              | **Keep**                                  | Semantic quality loop                                           |
| Memory                      | **Keep / constrain**                      | Project-specific state, not duplicate knowledge base            |
| Impact / Risk / Constraints | **Keep / measure**                        | Useful advisory inputs; prove value                             |
| Learning / Regression       | **Keep / isolate**                        | Useful feedback loop; avoid unnecessary hot-path cost           |
| Evidence / Experiments      | **Move to evaluation plane conceptually** | Valuable for framework validation, not every coding task        |
| Replication / Archive       | **Evaluation plane**                      | Research lifecycle, not minimum implementation path             |
| Documentation               | **Simplify / derive**                     | Reduce stale duplicated facts                                   |
| Examples                    | **Expand**                                | Highest-value missing evidence                                  |
| New intelligence modules    | **Defer**                                 | Current problem is validation of value, not capability shortage |

---

## 16. Priority roadmap

### P0 — executable evidence

- **1.** Finish scenario tests for `examples/crud` and `examples/authentication`.
- **2.** Add executable scenarios for dashboard, ecommerce and Kanban.
- **3.** Ensure each scenario records task → route → context → implementation → verification.

### P1 — comparative benchmark

- **4.** Define a small fixed frontend benchmark suite.
- **5.** Run baseline-agent vs FAIF-assisted-agent comparisons.
- **6.** Store provenance for model, agent, repository state, task and validation result.

### P1 — runtime isolation

- **7.** Identify advisory computations that are not needed for every task.
- **8.** Add explicit runtime modes, for example:

```text
minimal
standard
research
```

`minimal` should execute only the core routing/context/verification path. `research` may enable the full evidence and experiment chain.

### P2 — documentation consistency

- **9.** Resolve Node-version documentation drift.
- **10.** Add a check for duplicated authoritative runtime facts where practical.

### P2 — coverage semantics

- **11.** Represent explicit-invocation personas as a distinct coverage category.
- **12.** Avoid treating intentional explicit-only components as ordinary unreachable items.

### Deferred

- **13.** No new evidence subsystem.
- **14.** No new memory subsystem.
- **15.** No broad knowledge-catalog expansion unless benchmark results identify a concrete gap.

---

## 17. Proposed runtime modes

A future runtime contract could be:

```text
FAIF_RUNTIME_MODE=minimal

Repository Intel
→ Route
→ Context
→ Agent
→ Verify
→ Report
```

```text
FAIF_RUNTIME_MODE=standard

Repository Intel
→ Route
→ Context
→ Impact/Risk/Constraints
→ Agent
→ Verify
→ Judge/Rework
→ Memory
```

```text
FAIF_RUNTIME_MODE=research

Standard
→ Evidence
→ Experiment
→ Regression
→ Replication
→ Archive
```

The modes should be additive. `minimal` must remain useful and deterministic without research-only infrastructure.

---

## 18. Definition of success for the next phase

The next phase should be considered successful only if FAIF can demonstrate, on a fixed benchmark, at least some measurable improvement in one or more of these dimensions
without unacceptable regression in the others:

- implementation correctness;
- verification pass rate;
- number of repair iterations;
- unnecessary file changes;
- context consumed;
- time/token cost;
- regression frequency.

The audit intentionally does **not** declare a winner between baseline and FAIF. The purpose is to establish a reproducible measurement system so future architectural
decisions can be based on observed results.

---

## 19. Final audit decision

**Architecture status: healthy, but complexity-constrained.**

The project should now transition from **capability expansion** toward **empirical validation and runtime discipline**.

The recommended order is:

```text
Executable examples
        ↓
End-to-end scenarios
        ↓
Baseline vs FAIF benchmark
        ↓
Runtime mode separation
        ↓
Documentation drift cleanup
        ↓
Only then consider new capabilities
```

No mass deletion or rewrite is justified by the current evidence.
