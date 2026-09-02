---
name: Skill: Write Generic Types/Functions
description: Write Generic Types/Functions — hands-on reference with concrete steps, evidence-first checks and a finish checklist.
tier: core
---

# Skill: Write Generic Types/Functions

## When to Use

- A function or type needs to work across multiple concrete types while preserving type safety.

## Steps

- Only introduce a generic when there's a real need for reuse across 2+ concrete types — don't genericize prematurely.
- Constrain generics with `extends` to the minimum shape actually required, instead of leaving them unconstrained.
- Name generic parameters meaningfully for complex cases (`TItem`, `TResponse`) instead of just `T` when there are multiple.

## Checklist Before Finishing

- Generic is actually used with more than one concrete type somewhere in the codebase.
- Constraints prevent misuse at compile time (test by trying an invalid type).
