---
name: Production-Readiness Review
description: Gate a change before it ships — errors handled, secrets
  safe, observable, tested, and rollback-ready.
tier: core
tags:
  - quality
---

# Production-Readiness Review

Block every shippable risk before merge: failure paths, secrets,
observability, tests, and the way back.

## Purpose

Turn "works on my machine" into "safe to deploy Friday evening" —
every async path handled, nothing secret leaked, every breakage
reversible in one action.

## When To Use

- Final review before a change ships to production.
- A release candidate needs a rollback-safe confirmation pass.

## Method

1. **Failure paths first** (`rules/general/production.md`) — every
   async flow handles loading/error/empty; zero debug logs remain.
2. **Secrets audit** — env vars only, no keys in code, logs, or
   client bundles; check the diff for accidental leaks.
3. **Observability check** — error tracking, key metrics, and
   traceable request ids cover the changed surface.
4. **Rollback proof** — one action back (revert/redeploy), no manual
   migration; risky changes carry a kill-switch flag.
5. **Test gate** — new logic covered including error branches; full
   suite green on the release branch before sign-off.

## Checkpoints

- All production checklist items pass; failures block, never defer.
- Rollback path is trivially safe with no manual cleanup.
- Diff scanned for dead flags, TODO-ships, and bundle bloat.

## Done-when

- Reviewer can sign off knowing the change is handled, observable,
  tested, and reversible in one step.
