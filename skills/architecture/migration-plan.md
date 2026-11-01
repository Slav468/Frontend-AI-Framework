---
name: Migration Plan
description: Plan a large refactor or upgrade as a sequence of small, safe, verifiable steps — with an inventory, ordering by risk, per-step verification and a rollback
story.
tags:
  - architecture
tier: extended
---

# Migration Plan

Turn "we need to migrate X" into an executable plan: what exists, in what
order it moves, how each step is proven, and how to back out.

## When To Use

- Framework/library major upgrade, codemod campaign, or cross-cutting
  refactor (state lib, styling system, API client) too big for one PR.

## Method

1. **Inventory first**: count occurrences (grep, not memory) — call sites,
   config touchpoints, docs. The plan's size estimate comes from this number.
2. **Define the target and the bridge**: what the code looks like after, and
   the intermediate state that lets old and new coexist (adapters, dual
   paths). No bridge = big-bang = no rollback.
3. **Order by risk × dependency**: foundation first (types, adapters),
   low-traffic call sites second, critical paths last with extra scrutiny.
   Each step must leave the app deployable.
4. **Verification per step, named in advance**: which command/test/manual
   check proves step N worked. A step whose proof is "looks fine" isn't a
   step, it's a wish.
5. **Record and track**: the plan lives as a checklist (issue/PR description)
   with checkboxes; each merged step ticks one. Progress invisible = plan dead.
6. **Rollback story**: each step is independently revertable; if a step can't
   be reverted, it must be small enough to forward-fix cheaply.
7. **Freeze the target while you migrate**: feature work keeps adding old-style
   call sites after step 1 — add a lint rule (or codemod check) that blocks new
   usages of the legacy pattern, so the inventory count only shrinks. Without
   it the migration races a moving line and never converges.

## Checkpoints

- Inventory numbers exist; ordering is deliberate and stated.
- Every step has named verification and leaves main deployable.
- Codemods/scripts used where the change is mechanical (>20 sites).
- Lint/guard prevents new legacy usages; inventory decreases monotonically.

## Done-when

- The plan is written down as checkable steps, step 1 is executed and
  verified, and the end state matches the defined target.
