# FAIF v2.21 — Replication Queue + Evidence Retention/Archival Policy

## Purpose

v2.21 turns the advisory replication schedule from v2.20 into a bounded queue and adds an explicit evidence-retention policy. The layer is operationally useful without
becoming an autonomous experiment runner or a causal inference system.

## Replication Queue

`replication-queue.js` consumes v2.20 lifecycle scheduling output and creates a bounded queue:

- `DUE` — eligible for host-agent execution;
- `BLOCKED` — cannot be scheduled automatically, normally because evidence is expired;
- `NOT_DUE` — retained as a visible non-actionable item.

The queue is bounded by `maxQueueItems`. Ordering is deterministic and follows the configured priority order.

**Execution remains host-owned.** FAIF only creates evidence-backed queue items. It does not start a process, randomize variants, or modify source code.

## Evidence Retention

`evidence-retention.js` classifies execution records into:

- `ACTIVE`
- `RETAINED`
- `STALE`
- `EXPIRED`
- `ARCHIVED`
- `SUPERSEDED` (reserved for future explicit supersession workflows)

Recent evidence is protected by `retainRecentRecords` even when its age would otherwise make it archivable.

Archival is **approval-gated**. The default analysis only produces a recommendation. `archive --approve` records an explicit archival approval event and deliberately does
not delete or rewrite execution evidence.

## Safety boundaries

- No causal claims.
- No automatic policy promotion.
- No automatic experiment execution.
- No silent deletion of evidence.
- No automatic archival without explicit approval.
- Required deterministic validation remains authoritative.

## Commands

```bash
npm run replication:queue -- --project=/path/to/project
npm run replication:queue:save -- --project=/path/to/project
npm run replication:queue:validate -- --project=/path/to/project

npm run evidence:retention -- --project=/path/to/project
npm run evidence:retention:save -- --project=/path/to/project
npm run evidence:retention:validate -- --project=/path/to/project
npm run evidence:retention:archive -- --project=/path/to/project
npm run evidence:retention:archive:approve -- --project=/path/to/project
```

The non-approved archive command intentionally fails. This makes retention mutation explicit and auditable.

## Runtime integration

Runtime state and handoff expose:

- replication queue eligibility and blocked count;
- evidence-retention archive recommendations.

The runtime does not execute queue entries or mutate evidence automatically.
