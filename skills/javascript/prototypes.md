---
name: Prototypes
description: The prototype chain — how JS objects actually resolve properties, delegation over inheritance, class syntax as prototype sugar.
tier: extended
tags:
  - javascript
---

# Prototypes

JS has no classes in the classical sense — objects delegate to other objects
via the prototype chain. Understanding this explains the language's weirdest
bugs (`this` loss, `instanceof` surprises, shared mutable prototype state)
and keeps `class` usage honest.

## When To Use

- Debugging property resolution/"method not a function" issues, deciding
  between class instances and plain objects, or reading code that manipulates
  `__proto__`/`Object.create`.

## The chain

- Property lookup walks the chain: own properties → `Object.getPrototypeOf(obj)`
  → its prototype → … → `null`. Assignment creates an *own* property (it
  never writes up the chain — except setters inherited with getters).
- `class` is prototype sugar: methods live on `ClassName.prototype`,
  `super` walks the chain, `static` members on the constructor itself.
  The syntax changed; the semantics didn't.
- `instanceof X` checks whether `X.prototype` appears in the chain — it
  breaks across realms/iframes and with proxies/re-assignment; structural
  checks or brand flags are more robust for data from unknown origins.

## The classic traps

- **Shared prototype state**: methods on the prototype are shared (fine);
  *mutable default values* assigned on the prototype are shared too —
  `this.items = []` must happen per-instance (in constructor), never on the
  prototype.
- **`this` loss**: a method extracted from its object loses its receiver —
  `const f = obj.method; f()` is undefined-`this`. Bind/arrow/receiver-call
  at the point of detachment (`skills/javascript/vanilla-patterns`).
- **Inheritance deep chains** (`A → B → C → D`) are fragile: prefer
  composition/delegation — one level of `class` + function composition is
  the frontend norm (`skills/javascript/functional-patterns`).
- **`Object.create(null)`** for true dictionary objects (no inherited keys
  like `toString`); `{}` inherits Object.prototype — the reason
  `map[key]` lookups can hit surprises and `Object.hasOwn` exists.
- Never mutate built-in prototypes (`Array.prototype.foo = …`) — global
  breakage vector; polyfills only via `if (!Array.prototype.x)` with
  spec-compliant implementations.

## Rules

- Per-instance mutable state in constructors, never on prototypes.
- Inheritance depth capped (≤2); deeper reuse via composition/delegation.
- Built-in prototype mutation forbidden; dictionary objects use
  `Object.create(null)` or `Map`.

## Checkpoints

- No mutable defaults on prototypes; `this`-loss points bound.
- `instanceof` not relied on for cross-realm/unknown-origin data.
- Dictionary lookups immune to prototype keys (Map / null-prototype).

## Done-when

- Object creation uses prototypes deliberately (classes/`Object.create`)
  with per-instance state, shallow delegation instead of deep chains, and
  the team can read property resolution without consulting `__proto__`.

Source material: [Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru) (MIT), adapted.
