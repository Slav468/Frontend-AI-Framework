# Troubleshooting

## `NO_ELIGIBLE_AGENT`

**Meaning:** the registry contains no agent that satisfies capability and health policy for the task.

**Check:**

```bash
npm run agent:preflight
npm run agent:registry
npm run agent:select -- --task="<task>"
```

Configure a real host command or provide an explicit implementation command.

## `RUNTIME_BUSY`

**Meaning:** another runtime owns the project lock.

Check `.faif/runtime.lock`. A stale lock is recoverable by the runtime when the recorded process is no longer alive or the lock exceeds the configured stale threshold.

## `EVENT_SCHEMA_INVALID`

**Meaning:** runtime events do not satisfy the versioned event contract.

```bash
node scripts/unified-trace.js --project=.
npm run diagnostics -- --project=.
```

Do not treat the affected evidence as valid until the schema problem is resolved.

## Evidence integrity failure

Run:

```bash
npm run runtime:integrity -- --project=.
npm run diagnostics -- --project=.
```

Integrity failure is fail-closed. Do not manually edit terminal evidence to make hashes match.

## Reproducibility audit failure

Run:

```bash
node scripts/reproducibility-audit.js -- --manifest=.faif/reproducibility-<run-id>.json
```

Common causes are missing environment/config evidence or a snapshot hash mismatch.

## Reproducibility comparison reports drift

Drift is a factual difference between two manifests. Inspect the reported category before attributing significance. FAIF does not infer causality from drift alone.

## Verification fails

Inspect the execution report, verification metrics and remediation plan. A deterministic verification failure blocks acceptance until the host agent performs the required
remediation and final verification passes.

## Diagnostics exit with code 1

`ERROR` and `BLOCKED` findings intentionally produce a non-zero exit code. Use the remediation field in the diagnostic output as the next action rather than bypassing the
diagnostic result.

## No real agent installed

This is an expected development state. FAIF's adapter and runtime infrastructure can be tested without fabricating an external agent. Real-agent benchmark items remain
open until a genuine host provider is configured.
