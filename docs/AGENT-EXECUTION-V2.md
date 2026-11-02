# FAIF Agent Execution Layer v2.6

## Purpose

The execution layer is the stable machine-readable bridge between a host AI coding agent and FAIF. It separates responsibilities:

- **Host agent:** reads the task, edits source code, runs its own tools and applies rework.
- **FAIF:** classifies/routs the task, selects context, verifies repository state, evaluates evidence and persists execution state.

FAIF does not require proprietary access to Cline, Cursor, Codex, Claude Code or Gemini APIs.

## Contract

Entrypoint:

```bash
node scripts/agent-executor.js --input=task.json
```

Input:

```json
{
    "command": "prepare | verify | judge | rework | run",
    "project": "/path/to/project",
    "task": "Fix login form validation",
    "paths": ["src/features/auth/LoginForm.tsx"],
    "judge": true,
    "maxAttempts": 3
}
```

Output always contains:

```json
{
    "contractVersion": 1,
    "command": "prepare",
    "status": "IMPLEMENTATION_HANDOFF",
    "root": "/path/to/project",
    "task": "..."
}
```

## Commands

### prepare

Runs Context Engine + Router and returns the implementation handoff. No source code is changed by FAIF.

### verify

Runs deterministic verification and writes `.faif/execution/verification.json`.

### judge

Runs the configured LLM Judge against verification evidence, repository facts and supplied diff/evidence.

### rework

Executes a host-supplied rework command. The host agent remains responsible for deciding how source code is changed.

### run

Runs the existing Runtime orchestration contract, including optional implementation, verification, judge and bounded rework commands.

## Durable artifacts

Execution artifacts are written to:

```text
.faif/execution/
├── handoff.md
├── verification.json
├── judge.json
├── rework.json
└── run.json
```

Runtime events remain in `.faif/runtime-events.jsonl` and the runtime state remains in `.faif/runtime-state.json`.

## Completion invariant

A deterministic verification failure is authoritative. The LLM Judge cannot turn a deterministic `FAIL` into `PASS`.

A host adapter should report completion only after the executor returns `PASS`.

## Versioning

`contractVersion` is independent from the framework package version. The contract is intentionally stable so adapter integrations can evolve without coupling to every
FAIF catalog change.
