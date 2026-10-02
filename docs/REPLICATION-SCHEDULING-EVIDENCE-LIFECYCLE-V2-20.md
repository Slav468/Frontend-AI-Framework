# FAIF v2.20 — Replication Scheduling + Evidence Lifecycle Management

## Purpose

v2.20 prevents experiment evidence from being treated as permanently fresh. It tracks evidence age and emits a bounded, advisory schedule for replication.

## Lifecycle

- `FRESH`: latest observation is younger than the stale threshold.
- `STALE`: evidence has crossed the stale threshold and should be reviewed.
- `EXPIRED`: evidence has crossed the expiration threshold; automatic scheduling is blocked.
- `ARCHIVED`: reserved for explicitly archived evidence.
- `UNKNOWN`: timestamp is missing or invalid.

## Scheduling

The scheduler compares the age of the latest observation with a bounded replication interval. It emits `DUE`, `NOT_DUE`, or `BLOCKED`. Execution remains host-owned; FAIF
does not start tests, randomize variants, or modify source code.

## Safety contract

Lifecycle transitions and schedules are metadata, not causal evidence. They cannot weaken required validation, promote policy, or turn descriptive statistics into causal
claims.
