---
name: Web Workers
description: Offloading heavy computation to Web Workers — worker types, message passing, transferables, teardown and when offloading actually pays.
tier: extended
tags:
  - javascript
  - performance
---

# Web Workers

A worker runs JS off the main thread. The win is UI responsiveness, not raw
speed — offloading only pays when the work actually blocks the main thread.

## When To Use

- Work that measures >50–100ms per batch and would jank the UI: parsing large
  JSON/CSV, image/video processing, crypto, syntax highlighting, physics,
  fuzzy search over big datasets. Not for: DOM access (unavailable in
  workers), small tasks where message overhead exceeds the compute.

## The mechanics that matter

- **Types**: dedicated `new Worker(url)` (one consumer, the default), shared
  `SharedWorker` (multiple tabs — rare), `AudioWorker`/`Worklet` for their
  pipelines. Module workers: `new Worker(url, { type: 'module' })` for
  `import` inside the worker.
- **Messaging**: `postMessage` clones via structured clone (functions, DOM
  nodes, prototypes are lost). Pass large binary data as
  **transferables** (`postMessage(buf, [buf])`) — zero-copy, but the sender
  loses access.
- **Bundlers**: worker entry as a module — Vite `new Worker(new URL('./w.js',
  import.meta.url), { type: 'module' })`; webpack 5 `new Worker(new URL(...))`.
  Never hand-wave the URL — a wrong path fails at runtime, not build time.
- **Lifecycle**: worker stays alive until `terminate()`d (main thread) or
  `self.close()` (worker). Long-lived workers are created once and pooled;
  one-shot workers are terminated in a `finally`.
- **Errors**: `worker.onerror` is mandatory — an unhandled worker error is
  silent on the main thread.
- **Comlink-style RPC** (`Comlink.proxy`) replaces raw `postMessage` switch
  statements when the protocol grows past a couple of commands.

## Rules

- Worker code has no DOM/window access — plan the boundary: worker computes,
  main thread renders. `OffscreenCanvas` moves rendering itself into the
  worker when needed.
- Message protocol is versioned and shape-documented like an API (see
  `skills/api/api-contracts`); both sides validate messages (structured clone
  data is untrusted input from "another process").
- Cancellation: long jobs accept a cancel message or the main thread
  terminates — a queue that keeps churning after the user left the page is a
  leak.
- Feature-detect `window.Worker`; the fallback (main-thread chunking with
  `setTimeout` yields, or degrade gracefully) is designed, not assumed.

## Checkpoints

- The offloaded work was measured blocking before and non-blocking after.
- Large payloads use transferables or are restructured to avoid clone cost.
- `onerror` handled; one-shot workers terminated; pooled workers capped.
- Worker and main thread validate message shapes.

## Done-when

- The heavy work runs off the main thread with a measured before/after, the
  message protocol is typed and validated, teardown/cancellation is explicit,
  and the no-worker fallback path works.

Source material: [Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru) (MIT), adapted.
