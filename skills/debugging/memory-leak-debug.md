---
name: Memory Leak Debug
description: Diagnose frontend memory growth — heap snapshot comparison, detached nodes, listeners, timers, and subscriptions.
tier: extended
tags:
    - debugging
---

# Memory Leak Debug

## Purpose

Find what grows without release: detached DOM, listeners,
timers, or subscriptions — proved by heap snapshot comparison.

## When To Use

- Memory climbs over repeated actions without reload.
- Tab slows down the longer it stays open.
- Detached nodes or listener counts grow per navigation.
- An effect subscribes but never cleans up.

## Process

Follow `skills/CONTRACT.md` — the canonical 8-step skill process
(Inspect → Conventions → Reuse → Design → Implement → States →
Validate → Review). Apply the memory checkpoints below.

## Memory triage

- Reproduce with a repeatable loop: same action N times, then
  measure — a leak you cannot repeat cannot be verified.
- Compare heap snapshots before and after the loop: retained
  size growth, detached DOM trees, and listener counts.
- Walk retainers to the owner: missing effect cleanup, global
  listener, interval, websocket, observer, or cached reference
  holding the whole subtree alive.
- Fix the owner and re-run the identical loop; numbers must
  return to baseline, not just improve.
- Distinguish leak from legitimate growth: caches, memoization,
  and pooled buffers retain by design — a retainer that is a
  bounded cache is not the bug; unbounded growth per action is.

## Checkpoints (memory)

- Repeatable loop defined with before and after snapshots.
- Retainer path named down to the owning subscription.
- Cleanup added at the owner, not a manual GC workaround.
- Re-measured with the same loop; baseline restored.
- Bounded caches ruled out before declaring a leak.

## Done-when

- Leaking retainer named with snapshot proof; cleanup verified
  by identical re-measurement; a guard covers dispose.
