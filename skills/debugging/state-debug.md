---
name: State Debug
description: Diagnose distributed frontend state bugs — store, server cache, URL, and local state transitions traced over time.
tags:
    - debugging
tier: extended
---

# State Debug

## Purpose

Find why state is right here but wrong there: store, server
cache, URL, and local state traced as transitions over time.

## When To Use

- Data is correct in one view and stale in another.
- A mutation succeeds but the UI never updates.
- URL state and store state disagree after navigation.
- An optimistic update never resolves or double-applies.

## Process

Follow `skills/CONTRACT.md` — the canonical 8-step skill process
(Inspect → Conventions → Reuse → Design → Implement → States →
Validate → Review). Apply the state checkpoints below.

## State triage

- Map the owners: global store, server cache, URL params, and
  component-local state — name which one each view reads.
- Replay the transition timeline: which interaction wrote which
  owner, in what order, and which subscriber missed it.
- Check invalidation: mutation without cache invalidation, URL
  change without store sync, or an optimistic patch with no
  rollback on failure.
- Confirm with a store or query-devtools timeline, not with a
  re-read of the code.
- Suspect write ordering and closure capture when the timeline
  looks right: an event handler capturing a stale state snapshot,
  or two owners writing the same fact in one interaction.

## Checkpoints (state)

- Every reader mapped to its owning state slice.
- Transition timeline recorded with the missed update marked.
- Fix syncs or invalidates the owner, not a downstream copy.
- Regression guard asserts the transition, not just the pixels.
- Stale captures and write ordering ruled out with evidence.

## Done-when

- Missed transition named with timeline evidence; owner fixed;
  guard fails if the sync ever breaks again.
