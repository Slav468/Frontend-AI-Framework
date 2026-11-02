---
name: Create Types
description: Design types for a domain — unions over booleans, derived over duplicated, minimal exports — types that make invalid states unrepresentable.
tier: extended
tags:
    - typescript
---

# Create Types

Good types make wrong code not compile. Design the domain's types so the
compiler catches the mistakes humans would otherwise find in QA. Shape the
model from `templates/typescript/domain-types.md`; model finite machine-like
state as discriminated unions per `templates/typescript/union-state.md`.

## When To Use

- A new domain (entity, feature state, form values) needs its type layer.
- Types are being written by copy-paste and drift between files.

## Method

1. **Unrepresentable invalid states**: mutually exclusive options are
   unions, not booleans (`status: "draft" | "sent" | "failed"` beats
   `isSent` + `isFailed`, which compile fine into nonsense). State machines
   become discriminated unions (`snippets/typescript/async-result.ts`).
2. **Derive, don't duplicate**: `type User = z.infer<typeof UserSchema>`,
   `Pick<User, "id" | "name">`, `ReturnType<typeof fn>` — one declaration,
   everything else derived (`typescript/utility-types`). Two hand-written
   shapes that must stay in sync is a bug factory.
3. **Narrow the domain**: `string` for an email/id/status is `string`-
   shaped permission to be wrong — branded/union types where confusion is
   plausible (`snippets/typescript/brand-type.ts`).
4. **Minimal exports**: export the types consumers need, not the internal
   machinery; component props typed explicitly (no inferred `any` from
   default props); avoid `I`/`T` prefixes unless the project uses them.
5. **Precision where it bites**: `Record<OrderStatus, number>` instead of
   a loose object — exhaustiveness for free; `as const` for literal lists
   and their derived unions.
6. **Resist premature generics**: a generic parameter that's always used
   with one concrete type is abstraction tax — concretize until a second
   real caller appears; constraint (`extends`) defaults exist so callers
   don't repeat them.

## Checkpoints

- Invalid states unrepresentable (unions/discriminators, not boolean soup).
- Types derived from one source; no parallel hand-written shapes.
- Generics have more than one concrete instantiation or are concretized.

## Done-when

- Breaking the domain's rules produces a compile error (try one
  deliberately — that's the test), and consumers get types by derivation.
