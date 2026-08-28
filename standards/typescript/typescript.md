# TypeScript Standard

Verifiable TypeScript conventions: sound types at boundaries, no cheap `any`.

## Requirements

1. **Strict mode.** `strict: true`; no `@ts-ignore`/`@ts-expect-error` without a
   documented reason inline. New code adds no `any` (see checks below).
2. **Boundaries are typed.** API contracts, DTOs, storage shapes and event
   payloads are explicitly typed. Prefer runtime-validated contracts
   (zod/superstruct) at the trust/IO boundary — `z.infer` for the static side.
3. **Discriminated unions for states.** Model async/status/list states as unions
   with a `type`/`status` discriminant; narrow exhaustively (see
   `snippets/typescript/assert-never.ts`).
4. **Nullability is explicit.** No `!` non-null assertions in new code; use
   optional chaining, nullish coalescing, or explicit guards. `undefined` vs
   `null` meaning is consistent per module.
5. **Generics** only where they carry real type-safe abstraction (they earn their
   complexity); prefer function overloads/`satisfies` where appropriate.
6. **Brands/opaque types** for IDs and units that must never be mixed
   (`snippets/typescript/brand-type.ts`).
7. **No type-only runtime imports** — use `import type`.

## Verification

- `npm run typecheck` passes (CI gate).
- Grep check: `: any` / `<any>` count does not increase on newly added lines;
  existing `any` has a tracked TODO.
- API contract types stay in sync with schemas (generated, not hand-mirrored).

See `rules/frontend/typescript.md`, skills `typescript/type-review`,
`typescript/api-types`, templates `typescript/*`.
