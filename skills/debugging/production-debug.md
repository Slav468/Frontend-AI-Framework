---
name: Production Debug
description: Diagnose prod-only frontend failures — source maps, error monitoring, flags, and data-shape diffs without guessing.
tags:
    - debugging
tier: extended
---

# Production Debug

## Purpose

Find prod-only failures without guessing: source-mapped stacks,
error-monitoring context, flags, and data-shape diffs.

## When To Use

- Cannot reproduce locally; prod data, flags, or scripts differ.
- Sentry or RUM shows errors with no local repro.
- A third-party script or slow device is suspect.
- Rollback-versus-hotfix decision is on the table.

## Process

Follow `skills/CONTRACT.md` — the canonical 8-step skill process
(Inspect → Conventions → Reuse → Design → Implement → States →
Validate → Review). Apply the production checkpoints below.

## Production triage

- Read the monitored error properly: source-mapped stack, first
  frame in your code, release, breadcrumbs, and affected share.
- Diff prod against local: data shape, feature flags, injected
  scripts, and device or network profile — the gap is often
  the bug itself.
- Reproduce safely: mirrored data or flag state in staging, never
  live user mutation to test a hypothesis.
- Decide rollback versus hotfix by blast radius and confidence;
  a low-confidence hotfix on a wide outage loses to rollback.
- Check release and cache layers before the code: the bad build,
  a stale CDN/edge cache, or a half-rolled-out deploy fleet all
  present as "prod-only bugs" and are minutes to rule out.

## Checkpoints (production)

- Source-mapped stack with release and scope recorded.
- Prod-versus-local gap named explicitly.
- Safe staging repro before any prod change.
- Rollback-versus-hotfix call stated with blast radius.
- Release/deploy state and cache layers checked before code changes.

## Done-when

- Prod cause tied to monitored evidence; safe repro confirms it;
  monitoring or alert covers the recurrence.
