---
name: Memory Management
description: Designing for the JS memory model — GC realities, leak-proof ownership, WeakRef/WeakMap, large data via streams and pools, memory profiling.
tier: extended
tags:
  - javascript
  - performance
---

# Memory Management

JS has a garbage collector, not magic: anything reachable from a live root
is never collected. Memory work is designing ownership so the GC *can* free
things — plus recognizing the leak patterns before they hit the profiler.

## When To Use

- Long-lived SPAs growing in memory over hours, caching layers, large
  datasets in the client, or a heap-growth finding from the profiler
  (`skills/debugging/memory-leak-debug` owns the diagnosis; this skill owns
  the design).

## The model that matters

- **Reachability, not references**: a leaked object is one still reachable
  from a root (live DOM, global, module state, an active listener/timer).
  The collector handles cycles — the *design* problem is accidental roots.
- **Allocation cost is real**: short-lived objects are cheap (young
  generation), but allocation storms in hot loops cause GC pauses; reuse
  buffers/objects where profiling shows GC pressure.

## Leak-proof ownership (design rules)

- Every subscription names its unsubscribe: listeners, observers, timers,
  subscriptions are stored and removed in the matching teardown — component
  unmount, worker termination, stream close (`skills/javascript/browser-apis`).
- **Caches are bounded**: a `Map` used as a cache grows forever — cap it
  (LRU, max-size) or key it weakly. Unbounded arrays that only ever
  `push()` (event logs, pending queues) are slow leaks.
- **WeakMap/WeakSet** for metadata attached to DOM nodes/objects you don't
  own (widget state, handler registries): entries vanish when the key is
  collected, no manual bookkeeping. **WeakRef/FinalizationRegistry** for
  caches of large non-owned objects — and never for correctness-critical
  logic (finalizers are not guaranteed to run promptly or at all).
- **Timers and intervals** hold closures alive — every `setInterval` states
  its clear; `setTimeout` chains that self-reschedule terminate explicitly.
- Closures capture their whole scope: a long-lived callback referencing a
  big object pins it — extract the needed fields before binding.

## Large data in the client

- Don't materialize: stream/`File.stream()`/chunked processing over 50MB
  payloads (`skills/javascript/streams`) — flat memory regardless of size.
- `Blob`/`ArrayBuffer` for binary bulk; release explicit references
  (`url.revokeObjectURL`) after use — object URLs pin the blob.
- Object pools for hot-path allocation storms (particle systems, canvas
  games): fixed-size arrays, acquire/release discipline — only where
  profiling proves GC pressure.

## Profiling

- Memory tabs: heap snapshots (3-snapshot technique: baseline → action →
  again; compare retained size), allocation timeline for allocation storms,
  `performance.measureUserAgentSpecificMemory`/`performance.memory` for
  coarse trends. Detached DOM nodes in the snapshot = the classic UI leak.
- A memory fix ships with the before/after heap evidence, like any perf
  claim (`skills/performance/measurement`).

## Rules

- No unbounded client caches; every cache states its eviction policy.
- Weak* collections preferred for metadata on foreign lifecycles.
- Long-lived closures reviewed for what they pin; timers/listeners always
  paired with teardown.

## Checkpoints

- Every listener/observer/timer/subscription has a symmetric cleanup.
- Caches bounded; object URLs revoked; big datasets streamed not loaded.
- Heap snapshots verify stability across the target scenario.

## Done-when

- Ownership is designed (teardown symmetry, bounded caches, weak metadata),
  large data streams instead of loading, and a heap-snapshot pass proves the
  scenario holds steady instead of climbing.

Source material: [Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru) (MIT), adapted.
