---
name: Remove Any
description: Eliminate `any` from real code — trace the true shape, use unknown + narrowing, or justify the remainder — without breaking the runtime the types pretend to describe.
tier: extended
tags:
  - typescript
---

# Remove Any

Every `any` switches off the compiler for everything downstream of it. The
goal isn't zero (some are justified) — it's _every remaining `any` has a
written reason_.

## When To Use

- `any` appears in the diff, in lint output (`no-explicit-any`), or a
  codebase section is typed with escape hatches.

## Method

1. **Classify before fixing**: (a) unknown external data → `unknown` +
   schema validation, (b) genuinely dynamic (console args, generic passthrough)
   → `unknown` or a proper generic, (c) legacy untyped dependency → a
   minimal local interface for what you use, (d) temporary → `// TODO` with
   an issue number. Only (d) may remain, briefly.
2. **`unknown` is the honest `any`**: it forces narrowing at the use site —
   `typeof`, `in`, schema parse, or a type guard
   (`snippets/typescript/brand-type.ts` for the id-pattern). The narrowing
   code you're forced to write is often the bug the `any` was hiding.
3. **Type guards for repeated narrowing**: `function isUser(x: unknown): x
   is User` — but the guard must actually check (a `x is User` returning
   `true` unconditionally is an `any` with a nicer name). Schema-parse
   where a validator exists.

4. **Catch is `unknown`**: `catch (e)` in modern TS is `unknown` — handle
   it via the project error taxonomy (`api/error-normalization`), never
   `catch (e: any)`.
5. **Silent anys**: untyped callbacks, third-party libs without types, JSON
   parsing, `Object.entries` misuse, event handlers on dynamic elements —
   each is its own mini-fix pattern; grep `: any`, `as any`, `<any>` to
   find them all.

## Checkpoints

- No new `any` from the change; existing ones converted to `unknown` +
  narrowing, generic, or interface — or justified with TODO + issue.
- Type guards genuinely discriminate (they'd fail on the wrong type).

## Done-when

- The audited scope has zero unjustified `any` (grep-verified), and the
  code compiles and behaves identically — the narrowing added was
  behavior-preserving.
