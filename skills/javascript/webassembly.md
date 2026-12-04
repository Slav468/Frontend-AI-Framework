---
name: WebAssembly
description: Using WebAssembly from JS — when it pays, streaming compilation, memory boundary, JS↔WASM interop costs and fallbacks.
tier: extended
tags:
  - javascript
  - performance
---

# WebAssembly

WASM is a compilation target for CPU-bound, predictable-hot loops — codecs,
parsing, crypto, image/geometry math, ported native libraries. It is not a
generic "make JS faster" lever.

## When To Use

- A real workload profile shows hot pure computation: compression/zstd,
  Base64/AES, image resizing/encoding, source-map parsing, spreadsheet
  recalculation, ported C/C++/Rust libs. Not for: DOM-heavy code (WASM cannot
  touch the DOM), I/O-bound work, or code that is mostly gluing APIs.

## The mechanics that matter

- **Loading**: `WebAssembly.instantiateStreaming(fetch(url), imports)` —
  streams and compiles while downloading; fall back to `instantiate` +
  `arrayBuffer` when the server does not send the WASM MIME type
  (`application/wasm`). Module load is async — design the loading state
  (`skills/ui/loading-states`).
- **Memory boundary**: WASM linear memory is an `ArrayBuffer`; exchange data
  by writing into it (typed arrays over `memory.buffer`) or via exported
  helpers. Copying in/out is the real cost — batch data, don't call per
  element. Know the growth model (`memory.grow`, invalidating old views).
- **Interop cost**: JS↔WASM calls are cheap-ish but not free; string passing
  always copies + encodes. Keep call frequency low, payloads batched.
- **Toolchains**: Rust→`wasm-bindgen`/`wasm-pack` (the default choice for new
  code), C/C++→Emscripten, AssemblyScript for TS-flavored niche cases.
  `wasm-bindgen` generates the JS glue and typings.
- **Bundle/transport**: WASM ships as a separate asset — cache headers,
  integrity hash (`skills/security/http-security-headers` SRI), and a
  gzip/brotli check (WASM compresses well).

## Rules

- Every WASM dependency has a JS fallback or a designed failure path
  (unsupported browsers, CSP `wasm-unsafe-eval`/`script-src` implications —
  coordinate with the CSP policy, `unsafe-eval` is not required when
  `wasm-unsafe-eval` is set).
- Memory ownership is explicit: who frees, when `free()` is called — a leaked
  WASM heap does not GC. Wrap in a dispose/teardown API.
- Numbers crossing the boundary are validated (int width, NaN boxing) — the
  boundary is untrusted input.
- Performance claimed ⇒ measured: WASM wins are proven against the JS baseline
  with the real workload (`skills/performance/measurement`), including copy
  overhead.

## Checkpoints

- Load path: streaming with fallback, loading state designed, asset cached
  and integrity-checked.
- Boundary: batched data, explicit ownership/free, validated numbers.
- CSP allows WASM; fallback exists and works.

## Done-when

- The WASM module earns its complexity with a measured win over the JS
  baseline on the real workload, the memory boundary is owned and leak-free,
  and unsupported environments get the designed fallback.

Source material: [Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru) (MIT), adapted.
