# P8 — Unified Diagnostics

FAIF exposes a deterministic, read-only diagnostics contract through `faif diagnostics` / `npm run diagnostics`.

## Schema

Every diagnostic result uses `schemaVersion: 1` and `diagnosticSchemaVersion: 1`. Individual findings have:

- `code`
- `severity`: `INFO | WARN | ERROR | BLOCKED`
- `message`
- `details`
- `remediation`

Overall status is derived deterministically from the highest severity.

## Evidence links

Diagnostics correlate findings with `runId` where runtime evidence exists and inspect event-schema validity, runtime evidence integrity, reproducibility manifests, acceptance gates, and agent-selection blockers.

## Safety

Diagnostics are read-only. They never execute a coding agent, mutate source code, or silently repair evidence. Remediation is an actionable suggestion only.
