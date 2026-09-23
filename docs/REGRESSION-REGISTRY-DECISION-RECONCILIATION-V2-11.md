# Regression Registry + Decision Reconciliation v2.11

## Purpose

v2.11 closes the gap between observed learning evidence and durable project governance.
It adds a deterministic registry for recurring regressions, targeted validation profiles,
conflict detection, and explicit reconciliation of accepted project decisions with ADRs.

The layer is intentionally approval-gated. It does not silently create architectural
decisions, global rules, or source-code changes.

## Flow

```text
Verification + Self-Review
        ↓
Learning candidates / project memory
        ↓
Regression Registry
        ├─ recurrence detection
        ├─ targeted validation profiles
        └─ decision/constraint conflict detection
        ↓
Decision Reconciliation
        └─ accepted project decision → ADR → ADR index
```

## Regression registry

`config/regression-registry-v2.json` defines bounded registry limits and validation profiles.
`scripts/regression.js` provides the regression-registry and test-synthesis subcommands; the former `scripts/regression-registry.js` module is now exposed as `./regression.regressionRegistry`.

Recurring findings receive targeted validation profiles such as `forms`, `routing`,
`authentication`, `state`, `api`, `ui`, or `styling`. Profiles map to existing deterministic
verification gates; they are recommendations/evidence for the runtime and do not weaken the
standard verification contract.

The registry also compares active decisions with decision/constraint candidates and reports
overlapping evidence that requires human reconciliation.

## Decision reconciliation

Only `memory/decisions/*.md` records with `type: decision` and `status: active` are eligible.

Preview:

```bash
npm run decision:reconcile -- --project=/path/to/project
```

Apply explicitly:

```bash
npm run decision:reconcile:apply -- --project=/path/to/project
```

When applied, the engine creates an `Accepted` ADR with a `source_decision` pointer and adds
it to `docs/adr/README.md`. Re-running reconciliation is idempotent for already linked ADRs.

If unresolved decision/constraint conflicts exist, ADR creation is blocked until the conflict
is reviewed. This prevents contradictory project governance from being silently codified.

## Commands

```bash
npm run regression:build -- --project=/path/to/project
npm run regression:save -- --project=/path/to/project
npm run regression:validate -- --project=/path/to/project
npm run decision:reconcile -- --project=/path/to/project
npm run decision:reconcile:apply -- --project=/path/to/project
```

## Runtime integration

The runtime reads the registry as bounded evidence and includes:

- recurring finding count;
- targeted regression validation profiles;
- decision/constraint conflict count.

This evidence is added to the implementation handoff and runtime state. Existing risk,
impact, verification, self-review, judge/rework, and memory precedence remain authoritative.

## Safety and precedence

- User instructions override learned evidence.
- Accepted ADRs and explicit project constraints are not silently replaced.
- A single occurrence does not become a project rule.
- Recurrence does not itself approve a decision or constraint.
- ADR creation requires the explicit `--apply` action.
- Conflicting decision/constraint evidence blocks reconciliation.
- No source code is edited by the registry.

## Limitations

The registry uses bounded lexical/fingerprint evidence rather than semantic theorem proving.
Validation profiles select existing gate categories rather than inventing new test commands.
Human review remains required for architectural conflicts and promotion decisions.

## Next migration boundary

The next logical boundary is **adaptive validation + evidence quality scoring**: track whether
targeted regression profiles actually catch subsequent failures, score evidence quality over time,
and let approved project decisions influence routing/constraints through an explicit, auditable
policy rather than direct heuristic promotion.
