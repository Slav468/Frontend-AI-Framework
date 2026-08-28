# Checklist: TypeScript

Type-safety checklist. Run on any `.ts/.tsx` diff
(details: `rules/frontend/typescript.md`).

## Escapes

- [ ] No `any` — including sneaky forms (`as any`, untyped catch,
      `T = any` defaults); `unknown` + narrowing instead.
- [ ] No `@ts-ignore`; any `@ts-expect-error` has the error text in a
      comment and a reason.
- [ ] No unjustified non-null `!`; no `as X` casts without a written
      reason (or better: the fix upstream).

## Boundaries

- [ ] External data (API, URL params, storage, user input) parsed by a
      schema at the boundary — types derived from the schema, not parallel.
- [ ] Parse failures mapped to a designed behavior (error state, default),
      logged with the validation path.

## Types

- [ ] Mutually exclusive states are unions/discriminated unions — no
      boolean soup; `assertNever` in exhaustive switches.
- [ ] Types derived (infer/Pick/ReturnType) from one source; no
      hand-duplicated shapes.
- [ ] `strict` respected — no relaxations, no widening-to-green.
- [ ] Branded/union types where ids or statuses could be confused.
