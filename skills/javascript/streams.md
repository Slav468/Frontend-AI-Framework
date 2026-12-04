---
name: Streams
description: Web Streams API — ReadableStream/WritableStream/TransformStream, backpressure, fetch streaming and file processing pipelines.
tier: extended
tags:
  - javascript
  - performance
---

# Streams

Streams process data in chunks as it arrives instead of buffering the whole
payload — the difference between a 50MB upload that works and one that OOMs a
phone.

## When To Use

- Large payloads: file uploads/downloads, server-sent chunked responses,
  progressive parsing (CSV/JSON lines), compression pipelines, media
  processing. Not for: small JSON API responses — `response.json()` is
  simpler and fine (see `skills/api/create-api-service`).

## The mechanics that matter

- **ReadableStream**: `response.body` is already one; create custom ones with
  `new ReadableStream({ pull(controller) { … } })` — enqueue chunks, `close()`
  when done, `error(e)` on failure. Every path closes or errors the stream;
  an unclosed stream leaks its consumer.
- **WritableStream**: `new WritableStream({ write(chunk), close(), abort(e) })`.
  `getWriter()` for direct writes; `pipeTo()` for plumbing.
- **TransformStream**: mid-pipeline processors (decode/parse/encrypt) chained
  with `pipeThrough`. Text handling: `TextDecoderStream`/`TextEncoderStream`
  handle chunk-boundary splitting for you — do not hand-split UTF-8 chunks.
- **Backpressure**: the queue signals via `desiredSize` and the `pull`
  mechanism — a producer that ignores it becomes a memory leak. Consumer
  pace controls producer pace; that is the whole point.
- **Fetch streaming**: download — read `response.body` with a reader for
  progress (`content-length` header permitting); upload — duplex streams with
  `duplex: 'half'` (HTTP/2+; check target browsers, provide buffered
  fallback).
- **Cancellation**: `reader.cancel()` / `pipeTo({ signal: AbortSignal })` —
  streams are cancelled on teardown like any in-flight request
  (`skills/javascript/race-conditions`).

## Rules

- Parse incrementally: NDJSON line-by-line via a Transform; never accumulate
  the entire stream "temporarily" — that defeats the point.
- Errors propagate through the pipeline — one `catch` on the consumed end
  must cover producer, transforms and consumer; partial results are marked
  incomplete, not silently shown as full.
- Progress UI driven by bytes/ticks from the stream, capped update frequency
  (rAF throttle), cancellation wired to the same UI.
- File APIs bridge: `File`/`Blob` stream via `.stream()`; large files are
  processed chunk-wise, not `file.arrayBuffer()` wholesale.

## Checkpoints

- Every stream produced is consumed, closed/errored, and cancellable.
- Backpressure respected (no unbounded `enqueue` loops).
- Chunk-boundary text decoding handled via decoder streams.
- Large-file paths measured — memory stays flat, not proportional to file
  size.

## Done-when

- Large data flows through chunked pipelines with working backpressure,
  explicit error and cancellation paths, and flat memory regardless of
  payload size.

Source material: [Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru) (MIT), adapted.
