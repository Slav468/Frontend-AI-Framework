# Verification Engine v2

## Purpose

The Verification Engine is the post-implementation quality gate for FAIF v2.
It answers a different question from the Router:

- **Router** — what context and expertise should the agent use?
- **Verification Engine** — is the resulting change acceptable?

The first implementation is intentionally deterministic. It does not require an LLM provider.

## Pipeline

```text
Implementation
    ↓
Verification Engine
    ├─ typecheck
    ├─ lint
    ├─ tests
    ├─ build
    ├─ changed-files / diff checks
    └─ task-signal checks
    ↓
PASS / WARN / FAIL
    ↓
(optional future) LLM Judge
```

## CLI

```bash
node scripts/verification.js
node scripts/verification.js /path/to/project
node scripts/verification.js /path/to/project --task "Fix login form"
node scripts/verification.js /path/to/project --no-run --json
node scripts/verification.js /path/to/project --max-files=8
```

The engine detects npm/pnpm/yarn/bun from lockfiles and maps common quality scripts:

- `typecheck`, `type-check`, `check:types`
- `lint`
- `test`
- `build`

If a script is absent it is reported as `SKIP`, not as a failure. The first failing quality gate stops the remaining expensive gates.

## Result semantics

- **PASS** — no hard verification failures.
- **WARN** — no hard failure, but evidence is incomplete or ambiguous.
- **FAIL** — a deterministic quality gate failed or the changed-file policy was violated.

`WARN` exits with code 0. `FAIL` exits with code 1.

## Negative verification

The engine includes guardrails against common agent failure modes:

- too many changed files;
- modifications under generated/dependency directories;
- task/path mismatch when the task contains a concrete file hint.

These checks are intentionally conservative. A warning is not converted into a hard failure merely because an LLM might have made a questionable architectural choice.

## Why this is separate from evals

`docs/evals/` measures agent/framework behavior across scenarios.
The Verification Engine evaluates an actual implementation in a target repository.
They form a loop:

```text
real task → implementation → verification → evidence → eval/memory
```

## Current limitation

The engine does not yet judge semantic correctness, UX quality, architecture quality, or requirement satisfaction beyond simple task/path signals. Those belong to the
optional LLM Judge layer described in `docs/VERIFICATION-JUDGE-V2.md`.
