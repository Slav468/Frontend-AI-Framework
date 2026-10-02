# FAIF v2.9 — Constraint Engine + Self-Review

## Goal

Turn repository evidence into explicit, bounded implementation constraints and add an independent deterministic review pass after implementation.

## Flow

```text
Repository Intelligence
        ↓
Convention Miner + Dependency Intelligence
        ↓
Impact + Risk
        ↓
Constraint Engine
        ↓
Implementation Handoff
        ↓
Host Agent Implementation
        ↓
Verification
        ↓
Self-Review
        ↓
Judge / Rework
```

## Constraint levels

- `REQUIRED` — implementation must follow the evidence-backed rule unless an explicit higher-precedence decision applies.
- `RECOMMENDED` — useful project convention with insufficient confidence for hard enforcement.
- `REVIEW` — compatibility uncertainty must be resolved before finalization.
- `BLOCKING` — deterministic evidence identifies a change that must not be accepted automatically.

## Convention policy

Only high-confidence configured convention kinds can become `REQUIRED`. Medium-confidence observations remain advisory. This prevents a statistical majority in a small or
mixed repository from silently becoming a hard rule.

## Dependency policy

Compatibility signals from Dependency Intelligence become explicit constraints. Known incompatible/unsupported signals are blocking; `review` signals require a
compatibility review.

## Risk and impact

Risk and impact expand the inspection and review surface. High/critical risk or high/critical impact adds impact/regression review requirements rather than forcing every
task through the full production validation pipeline.

## Self-Review

The deterministic reviewer checks:

1. changed-file scope;
2. protected/generated paths;
3. blocking constraints;
4. risk/impact review requirements;
5. availability of verification evidence;
6. bounded diff evidence.

It returns `PASS`, `WARN` or `FAIL`. `FAIL` is a completion blocker and can trigger rework.

## Design rule

```text
Evidence → Constraint → Implementation → Verification → Review
```

The system must never turn an observed convention into an unconditional global rule merely because it was common in the scanned files.
