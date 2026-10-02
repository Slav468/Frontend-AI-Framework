# P4 — Memory & Learning Quality

## Purpose

P4 turns project memory into an evidence-backed subsystem. Memory is not treated as permanent truth: usefulness is measured, stale records can decay, and invalidation is
explicit and auditable.

## Components

- `scripts/memory.js` — validation/query of canonical memory records.
- `scripts/learning-loop.js` — extracts bounded success/failure/decision candidates.
- `scripts/memory-quality.js` — usefulness, usage evidence, decay and invalidation.
- `config/memory-quality-v1.json` — deterministic decay thresholds.

## Usefulness

Memory usefulness is derived from explicit usage evidence in `.faif/memory-usage.jsonl` and recurrence/confidence metadata. The framework does not infer that a memory is
useful merely because it exists.

```text
memory selected
     ↓
explicit usage event
     ↓
outcome PASS / FAIL
     ↓
usefulness score
```

## Decay

A record becomes `stale` when it is old enough and has low measured usefulness. Decay is bounded and deterministic. It does not delete records.

## Invalidation

Invalidation changes `status` to `invalid` and records `invalidatedAt` and `invalidatedReason`. An audit event is appended to `.faif/memory-feedback.jsonl`.

## Learning safety

Successful and failed patterns remain evidence/candidates until the existing promotion policy is satisfied. Decisions and constraints still require explicit approval.

## CLI

```text
npm run memory:quality
npm run memory:use -- --ids=L1 --outcome=PASS --task="fix forms"
npm run memory:decay
npm run memory:invalidate -- --id=L1 --reason="superseded"
```

No automatic memory mutation is allowed to silently become a global rule.
