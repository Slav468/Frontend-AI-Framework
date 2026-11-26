---
name: Typescript Debug
description: Debug type-level failures — unhelpful compiler errors, mystery inference, generic mismatches — by interrogating the types with the tools instead of casting your way out.
tier: extended
tags:
  - typescript
  - debugging
---

# Typescript Debug

"The compiler is wrong" usually means "I can't read the error". Interrogate
types with the editor's tools; the cast-escape is the last resort, never the
first.

## When To Use

- A cryptic generic error, a value that "should be" the right type, or
  inference producing something unexpected.

## Method

1. **Read the error inside-out**: TS errors report the mismatch at the
   deepest leaf. Find the two concrete types it names, diff them — most
   confusion is optional vs required, literal vs widened, or `undefined`
   sneaking in.
2. **Hover-first debugging**: hover the value, the function, the property;
   use "quick info" and "go to definition". If the hovered type isn't what
   you assumed, the assumption was the bug — common with inference from
   `as const` (narrow literals), array methods, and union returns.
3. **Interrogate deliberately**: assign the suspect to an annotated
   `const x: ExpectedType = ...` — the error tells you exactly how the
   actual differs. `type X = typeof value` + editor hover for complex
   inference. This is the type system's `console.log`.
4. **Narrow, don't cast**: if `x` "is" a `Foo` but the compiler disagrees,
   the compiler is usually right at some path — add a guard/narrowing or
   fix the declared type. `as Foo` compiles today and lies forever.
5. **Minimal repro for generic errors**: copy the failing call into a
   scratch file, shrink the generic until the error is readable, then apply
   the insight to the real signature (`typescript-debug` reuses the
   root-cause discipline at the type level).
6. **Check your versions**: lib/target mismatches (DOM lib, ES target),
   duplicate `@types` packages, and stale TS server produce errors that
   vanish after a server restart — rule this out before deep debugging.

## Checkpoints

- Actual vs expected types compared via hover/annotation — evidence, not
  vibes.
- No `as` cast introduced as the fix; the type mismatch itself was
  corrected.

## Done-when

- The fix makes the types true (not silenced), the original error's root
  cause is stated in one sentence, and no new casts were added.
