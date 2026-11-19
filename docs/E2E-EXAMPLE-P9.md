# Complete E2E Example

This example demonstrates the complete FAIF lifecycle without pretending that a real external coding agent exists.

## 1. Preflight

```bash
npm install
npm test
npm run validate:fast
npm run agent:preflight
```

The preflight reports which supported host-agent CLIs are actually installed. No provider is assumed to exist.

## 2. Prepare a host command

Set an explicit implementation command understood by the host adapter. The command receives `{task}`, `{project}` and `{handoff}` placeholders.

```bash
set FAIF_HOST_AGENT_COMMAND=<your-host-agent-command>
```

Do not replace this with a fake success command when measuring real-agent performance.

## 3. Execute

```bash
npm run runtime -- "Create a login form with validation"
```

The runtime creates a `runId`, builds context, routes the task, selects an eligible agent, persists the implementation state, invokes the host command, verifies the
result and records terminal evidence.

## 4. Inspect evidence

```bash
npm run trace -- --project=.
node scripts/unified-trace.js --project=.
npm run runtime:integrity -- --project=.
npm run repro -- --project=.
npm run diagnostics -- --project=.
```

## 5. Export an audit bundle

```bash
node scripts/evidence-export.js --project=.
npm run evidence:bundle -- --project=.
npm run report -- --project=.
```

Exports are read-only projections. They do not rerun implementation.

## 6. Compare runs

```bash
node scripts/reproducibility-compare.js -- --left=.faif/reproducibility-<run-a>.json --right=.faif/reproducibility-<run-b>.json
node scripts/reproducibility-audit.js -- --manifest=.faif/reproducibility-<run-a>.json
```

The comparison reports evidence drift by source, environment, runtime, agent, configuration, context, task and state. It does not claim causal attribution.

## 7. Rework

If verification produces a deterministic blocking failure, FAIF can enter the rework path. The rework implementation remains host-agent-owned; FAIF supplies evidence and
remediation guidance.

## 8. Acceptance

A run is accepted only when the configured verification and evidence gates are satisfied. Missing external-agent evidence is not converted into PASS.
