# FAIF Extension API

FAIF exposes JavaScript module APIs for host integrations, tests and higher-level tooling. These APIs are intentionally small and deterministic where possible.

## Runtime

`require('./scripts/runtime')`

- `run(task, opts)` — execute the FAIF runtime with an explicit host implementation command when implementation is required.
- `renderHandoff(runtime)` — render the implementation handoff from runtime evidence.
- `isHighRisk(task)` — apply the configured high-risk task keyword policy.

## Agent selection

`require('./scripts/agent-selection')`

- `loadPolicy()`
- `scoreCapability(agent, task)`
- `scoreAgent(agent, task, policy)`
- `rank(agents, task, policy)`
- `select(agents, task, policy, options)`
- `explain(selection)`

Agent commands remain host-owned. The selection API must not invent executable commands.

## Verification

`require('./scripts/verification')`

- `buildReport(...)`
- `detectPackageManager(...)`
- `runQualityGates(...)`
- `gitDiff(...)`
- `changedFilesCheck(...)`
- `taskSignalCheck(...)`

Verification functions produce evidence; they do not perform source remediation.

## Evidence export

`require('./scripts/evidence-export')`

- `build(project, runId)` — build a read-only evidence projection containing event schema, integrity, reproducibility, trace and artifact metadata.

The export contract explicitly excludes source code and secrets and never reruns an agent.

## Reproducibility

`require('./scripts/reproducibility')`

- `build(project, runId)`
- `sha(value)`

`require('./scripts/reproducibility-compare')`

- `compare(left, right)`
- `diff(left, right)`
- `load(ref)`

`require('./scripts/reproducibility-audit')`

- `audit(manifest)`
- `load(ref)`
- `sha(value)`

## Diagnostics

`require('./scripts/diagnostics')`

- `diagnose(project, options)`
- `result(project, diagnostics, runId)`
- `item(code, severity, message, details, remediation)`

Diagnostics use the versioned severity model `INFO | WARN | ERROR | BLOCKED` and are read-only.

## Compatibility rules

1. Preserve existing schema versions unless introducing a new version intentionally.
2. Add fields without changing the meaning of existing fields.
3. Keep deterministic decision inputs explicit.
4. Do not fabricate external-agent execution evidence.
5. Keep source mutation behind the host-agent boundary.
6. Add regression coverage for every new public contract.
