# Configuration Versioning (config/)

FAIF stores runtime configuration in `config/`. Over time two generations of
config files have emerged:

- **`*-v1.json`** — baseline/core configuration (the original contract)
- **`*-v2.json`** — extended intelligence layer (added in v2.12–v2.23)

This document explains the split, which config is authoritative, and the
versioning policy going forward.

---

## 1. Baseline configuration (`*-v1.json`)

These files define the **core FAIF contract**. They are referenced by the
installer, the release gate, health checks and the agent adapters. They are
stable and rarely change.

| File | Purpose |
|------|---------|
| `agent-installation-v1.json` | Global vs project scope, skill tiers, per-agent layer overrides |
| `agent-registry-v1.json` | Project agent registry schema |
| `agent-selection-v1.json` | Agent selection rules and precedence |
| `audit-rules-v1.json` | Rules that audits must enforce |
| `context-quality-v1.json` | Context quality metrics thresholds |
| `evidence-event-schema-v1.json` | Schema for runtime evidence events |
| `memory-quality-v1.json` | Memory layer quality gates |
| `release-gates-v1.json` | Blocking release gates and their commands |
| `resource-limits-v1.json` | CPU/memory/disk limits for the sandbox |
| `verification-confidence-v1.json` | Confidence scoring for verification results |

**Policy:** v1 configs are the authoritative source for core behaviour. They
are versioned together with the framework (`package.json` version). Do not
create `*-v2` variants of these files unless a breaking change to the core
contract is required.

---

## 2. Extended intelligence layer (`*-v2.json`)

These files define the **advisory/research subsystem** added in the v2.x
releases (provenance, experiments, replication, evidence quality, validation
intelligence, risk, impact, constraints, learning, self-review, etc.). They are
loaded on demand — not part of the mandatory core path.

The full list (35 files):

| File | Domain |
|------|--------|
| `adaptive-validation-v2.json` | Adaptive validation behaviour |
| `archive-integrity-v2.json` | Archive integrity checks |
| `causal-evidence-v2.json` | Causal evidence graph |
| `constraints-v2.json` | Constraint definitions |
| `conventions-v2.json` | Authoring conventions |
| `counterfactual-validation-v2.json` | Counterfactual validation |
| `dependencies-v2.json` | Dependency tracking and baseline |
| `evidence-archive-index-v2.json` | Evidence archive indexing |
| `evidence-provenance-v2.json` | Evidence provenance tracking |
| `evidence-quality-gates-v2.json` | Evidence quality gates |
| `evidence-quality-v2.json` | Evidence quality metrics |
| `evidence-retention-v2.json` | Evidence retention policy |
| `experiment-design-v2.json` | Experiment design parameters |
| `experiment-execution-v2.json` | Experiment execution engine |
| `experiment-lifecycle-v2.json` | Experiment lifecycle management |
| `impact-v2.json` | Impact assessment |
| `learning-v2.json` | Learning loop configuration |
| `memory-v2.json` | Memory layer configuration |
| `provenance-reconciliation-v2.json` | Provenance reconciliation |
| `regression-registry-v2.json` | Regression test registry |
| `regression-test-synthesis-v2.json` | Regression test synthesis |
| `replication-queue-v2.json` | Replication queue |
| `replication-worker-v2.json` | Replication worker |
| `reproducibility-v2.json` | Reproducibility manifest |
| `risk-v2.json` | Risk assessment |
| `routing-v2.json` | Task routing policy, budgets, priorities |
| `runtime-v2.json` | Runtime configuration |
| `self-review-v2.json` | Self-review rules |
| `statistical-outcome-v2.json` | Statistical outcome analysis |
| `test-effectiveness-v2.json` | Test effectiveness metrics |
| `validation-outcome-attribution-v2.json` | Validation outcome attribution |
| `validation-policy-learning-v2.json` | Validation policy learning |
| `validation-portfolio-v2.json` | Validation portfolio |
| `verification-v2.json` | Verification configuration |
| `worker-result-reconciliation-v2.json` | Worker result reconciliation |

**Policy:** v2 configs are additive — they extend the framework with optional
intelligence capabilities. They are **not** replacements for v1 configs. A v2
config with the same domain as a v1 config (e.g. `memory-v2.json` vs
`memory-quality-v1.json`) addresses a different layer of the stack.

---

## 3. Configuration without version suffix

| File | Purpose |
|------|---------|
| `config/layers.yaml` | Skill tier definitions (core / extended / all) |
| `config/technology-baseline.json` | Technology version baseline for routing |

These are version-agnostic and updated as needed.

---

## 4. Versioning policy

1. **v1 configs are stable.** Changes to `*-v1.json` files require a minor or
   major framework version bump and are recorded in `CHANGELOG.md`.

2. **v2 configs are additive.** New v2 configs can be added in any release.
   Existing v2 configs are extended, not replaced.

3. **No `*-v3` yet.** If a future release requires a breaking change to a v2
   config, a `*-v3` variant may be created with a migration path documented in
   `CHANGELOG.md`.

4. **Never delete a config file.** Deprecated configs remain in place so
   existing installations continue to work. New configs should use the next
   available version suffix.

---

## 5. How to read this in code

- `scripts/adapter-registry.js` — canonical adapter identity (home, root, bootstrap)
- `scripts/agent-installation.js` — implements `agent-installation-v1.json`
- `scripts/release.js` — implements `release-gates-v1.json`
- `scripts/health.js` — checks version drift against `package.json`
- `scripts/route-task.js` — reads `routing-v2.json` for task routing
