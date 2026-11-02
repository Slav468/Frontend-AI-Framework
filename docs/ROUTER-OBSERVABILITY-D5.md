# D5 — Router Observability

## Goal

Make FAIF routing decisions inspectable and reproducible without introducing a second routing mechanism.

## Decision trace

`node scripts/route-task.js "<task>" --path <file> --json` now emits `decisionTrace` alongside the existing routing result.

The trace contains:

- `schemaVersion` — trace contract version;
- `routerVersion` — routing configuration version;
- `deterministic` — indicates that the trace contains no runtime timestamp/random identifier;
- `input` — task and paths supplied to the router;
- `classification` — task type and complexity;
- `signals` — candidate trigger scores/reasons, paths and memory matches;
- `decisions` — selected/loaded triggers, personas, skills and final context;
- `context` — estimated token usage and budget state;
- `rationale` — stage-level explanation of the selection rules and evidence.

## Contract

The trace is evidence of the router's decision process. It must describe decisions already made by the existing router rather than reimplement routing logic.

A future runtime can persist this object as execution evidence and D6 can consume the same structure for context-quality metrics.

## Example

```json
{
    "schemaVersion": 1,
    "routerVersion": 2,
    "deterministic": true,
    "input": {
        "task": "Fix the React form validation",
        "paths": ["src/features/form.tsx"]
    },
    "classification": {
        "taskType": "debug",
        "complexity": "normal"
    },
    "decisions": {
        "primaryTrigger": "forms",
        "personas": ["senior-frontend-engineer"]
    }
}
```

## Verification

D5 adds tests for:

1. trace schema and required sections;
2. deterministic output for identical inputs;
3. CLI `--json` exposure of `decisionTrace`.
