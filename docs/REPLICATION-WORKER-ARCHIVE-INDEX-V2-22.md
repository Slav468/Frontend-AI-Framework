# FAIF v2.22 — Replication Worker Contract + Evidence Archive Index

## Purpose

v2.22 turns the v2.21 replication queue into a stable handoff contract for a host-owned worker and adds a read-only index over explicitly approved archival events.

## Replication Worker Contract

`scripts/replication-worker.js` consumes eligible `DUE` queue items and the latest execution evidence for each experiment. It produces a bounded contract with:

- `contractVersion` for machine-readable compatibility;
- `contractId` and `queueId`;
- experiment/task/variant identity;
- baseline execution evidence;
- explicit requirements for fresh reproducibility evidence;
- `HOST_OWNED` execution and source-edit policies;
- `causalClaim: NONE`.

The worker contract is a **handoff**, not an execution engine. The host agent must create a new `runId`, repository-state hash, environment ID, command fingerprint and input fingerprint for the new observation. FAIF does not edit source code, start processes, randomize variants, or declare causal effects.

## Evidence Archive Index

`scripts/evidence-archive-index.js` reads only `ARCHIVE_APPROVAL` events emitted by the v2.21 approval-gated retention layer. It creates a compact index pointing to the original execution IDs.

The index:

- does not delete or rewrite execution evidence;
- records whether each execution reference still exists;
- reports orphan references as validation failures;
- is `INDEX_ONLY` and has no archival mutation capability;
- never interprets archival state as causal evidence.

## Commands

```bash
npm run replication:worker -- --project=/path/to/project
npm run replication:worker:validate -- --project=/path/to/project

npm run evidence:archive:index -- --project=/path/to/project
npm run evidence:archive:index:save -- --project=/path/to/project
npm run evidence:archive:index:validate -- --project=/path/to/project
```

## Runtime integration

Runtime state and handoff expose:

- the bounded replication-worker contract;
- archive-index entry/reference counts.

Neither layer executes replication work or mutates archived evidence automatically.

## Safety boundaries

- Host agent owns execution and source-code changes.
- Fresh reproducibility fields are mandatory for new execution evidence.
- Archive index is derived from explicit approval events only.
- Orphan archive references fail validation.
- No causal claims or automatic policy promotion.
