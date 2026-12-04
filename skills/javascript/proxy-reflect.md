---
name: Proxy and Reflect
description: Proxy/Reflect metaprogramming — validation and reactive proxies, trap inventory, Reflect pairing, performance costs and when a plain wrapper wins.
tier: extended
tags:
  - javascript
---

# Proxy and Reflect

`Proxy` intercepts fundamental object operations (get/set/has/delete/apply…);
`Reflect` is the default-behavior API the traps forward to. Together they
power validation layers, reactivity systems (Vue's reactivity *is* a Proxy)
and API hardening — at a per-operation cost that must be justified.

## When To Use

- Cross-cutting object behavior that can't be expressed by wrapping: input
  validation on assignment, access logging/audit, deprecation warnings,
  negative-index arrays, reactive state systems. Not for: single-property
  logic (a getter/setter is simpler), hot-path data structures (proxy tax on
  every operation).

## The trap inventory that matters

- **`get`** — intercept reads: defaults, computed aliases, access logging.
  Always forward unknown keys via `Reflect.get(target, prop, receiver)` —
  dropping the `receiver` breaks getters/inheritance.
- **`set`** — assignment validation: type/range checks that *throw* on bad
  data (fail fast at the boundary instead of downstream), or silent clamp —
  pick one and document it. Return `true`/`false` strictly (`false` in
  non-strict mode throws TypeError — which is usually what you want for
  validation).
- **`has` / `deleteProperty` / `ownKeys`** — hide internals from `in`,
  `delete`, `Object.keys`: the "private members" pattern (prefix `_` filtered
  in `ownKeys`, guarded `deleteProperty`). Invariants: `ownKeys` must stay
  consistent with the target's non-configurable props or the engine throws.
- **`apply` / `construct`** — function proxies: argument transformation,
  call counting, memoization wrappers, "callable class" hybrids.
- **Revocable**: `Proxy.revocable(target, handler)` for sandboxed/temporary
  access — after `revoke()`, every operation throws. Use for plugin APIs and
  temporary debug handles; a non-revocable proxy leaks forever.

## Reflect pairing

- Every trap has a `Reflect.*` twin with the operation's default semantics —
  forwarding through Reflect preserves `this`/receiver behavior that manual
  `target[prop]` re-implementation breaks. Handler shape: intercept → check →
  `Reflect` forward (or reject). No trap body without either.

## Discipline

- **Proxy everything costs**: each intercepted op adds indirection; a proxy
  over a hot loop's data structure shows up in profiles. Proxy boundaries
  (input objects, API payloads, state containers), not internal arrays.
- **Identity breaks**: `proxy !== target`, `instanceof` can lie, `Map`/`Set`
  internals bypass traps entirely (native methods read slots, not
  properties) — proxying a Map without binding its methods to the target is
  the classic silent bug.
- **Nested objects**: `set` traps fire only for the proxied object — deep
  reactivity needs recursive proxying (what Vue does). Don't assume depth.
- A hand-written wrapper class with explicit methods is clearer than a
  generic proxy when the intercepted operations are few and known — proxy
  earns its keep on *open-ended* interception (any property, any time).

## Rules

- Every handler documents its contract (what it validates/decorates, what
  passes through) and forwards the rest via `Reflect`.
- No proxies over hot-path internals; no proxy without a stated problem.
- Revocable for any plugin/temporary surface; revocation tested.

## Checkpoints

- Traps forward via `Reflect` with correct receiver; invariants respected.
- Identity/`instanceof`/Map-Set caveats handled or excluded by design.
- Proxy boundary placement justified; perf measured if in a warm path
  (`skills/performance/measurement`).

## Done-when

- Cross-cutting object behavior lives in documented, revocable-where-needed
  proxies that forward defaults via Reflect — validation/reactivity works at
  boundaries without taxing hot paths, and simpler wrappers were considered.

Source material: [Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru) (MIT), adapted.
