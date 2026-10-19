---
name: Architecture Review
description: Review a changeset or system for structural health — layering, boundaries, dependency direction, duplication across modules — with severity-rated, actionable
findings.
tier: core
tags:
  - architecture
---

# Architecture Review

Audit structure, not style: does the change respect the project's layering,
dependency direction and module boundaries — and where will today's shortcut
hurt in six months?

## When To Use

- A PR crosses module boundaries, adds a shared layer, or introduces a new
  pattern others will copy.
- Periodic health check of a growing feature/module.

## What to check

- **Dependency direction**: imports point downward (UI → hooks/services →
  shared), never sideways into a sibling feature's internals or upward into
  app shells (`rules/architecture/dependencies.md`). Relative paths that
  escape a feature (`../../..`) are a finding.
- **Boundary integrity**: one feature reaching into another's components,
  types or stores instead of via a public interface / shared module.
- **Duplication with a future**: two similar blocks is noise; three near-
  copies with drift is an extraction finding (`architecture/extract-module`).
- **State and data flow**: server state cached per-module consistently;
  global stores not used as a dumping ground; no hidden write paths.
- **Naming and placement**: a file's location matches its role — if you can't
  guess the file from its role, structure failed.
- **Change locality**: one feature touching many unrelated modules
  (shotgun surgery) signals a boundary that doesn't match the change's
  actual blast radius — count the modules and ask why each was in the way.

## Report format

- `file:line` — severity (blocker / should-fix / note) — the concrete future
  cost (who breaks, when) — the minimal fix or follow-up task.

## Checkpoints

- Findings name the boundary/dependency violated, not just "complex".
- Every blocker has a minimal concrete fix; tastes are marked as notes.
- Shotgun-surgery findings count the touched modules and explain the
  coupling that forced them.

## Done-when

- The review separates structural defects from preference, ranks them by
  future cost, and leaves a diff that can be applied without redesign.
