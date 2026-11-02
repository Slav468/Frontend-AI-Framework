---
name: Domain Modeling
description: Designs and validates data models and domain structures. Ensures types, relationships, and business rules are sound and represent the problem domain accurately without duplication or inconsistency.
tier: extended
tags:
    - domain-modeling
    - types
    - design
category: architecture
---

# Domain Modeling

Design and validate data models and domain structures — ensuring types, relationships, and business
rules are sound and accurately represent the problem domain without duplication or inconsistency.

## When To Use

- Designing or evolving the core data model for a feature or application.
- Introducing new domain concepts or value objects.
- Resolving inconsistent or duplicated type definitions across the codebase.
- Translating business requirements into type-safe domain structures.
- Refactoring a data model that has accrued inconsistencies or technical debt.

## When NOT To Use

- Database implementation details (Supabase, Postgres) — use `skills/api/supabase-postgres-best-practices.md`.
- API transport layer errors — use `skills/api/error-normalization.md`.
- General architectural evaluation — use `skills/architecture/codebase-design.md`.
- TypeScript type syntax guidance — use `skills/typescript/type-narrowing.md` and related TS skills.
- Component-level data fetching — use `skills/api/create-api-service.md` or `skills/react/data-fetching.md`.

## Method

Follow `skills/CONTRACT.md`. Apply the checkpoints below inside each step:

1. **Identify** the core entities, value objects, and aggregates from the business domain.
2. **Map** relationships — one-to-one, one-to-many, many-to-many — and enforce them in the type system.
3. **Encode** business rules as invariants within the domain types, not scattered across call sites.
4. **Validate** that every domain concept appears in exactly one place — no duplicate or parallel type definitions.
5. **Confirm** the model is consistent with the database schema and API contract (see `skills/api/api-review.md`).

## Checkpoints

- [ ] Core entities and value objects are identified and named after the business domain.
- [ ] Relationships between entities are explicit and enforced through the type system.
- [ ] Business rules are encoded as invariants within domain types, not spread across handlers.
- [ ] No concept is duplicated across multiple type definitions — single source of truth per domain entity.
- [ ] Discriminated unions are used where a value can be one of several known variants.
- [ ] The model is consistent with the database schema and API transport contract.
- [ ] Null/undefined edge cases are handled explicitly, not left as implicit undefined branches.

## Done-when

- The domain model is defined with entities, value objects, and their relationships clearly typed.
- Business invariants are encoded in the types, with no duplicated concept definitions.
- The model is validated against the database schema and API contract.
- Edge cases (null, empty, invalid states) are handled explicitly in the type structure.

## See also

- `skills/api/supabase-postgres-best-practices.md` — database schema and RLS policies.
- `skills/api/api-review.md` — validating typed contracts against transport responses.
- `skills/architecture/codebase-design.md` — overall architecture and layering.
- `skills/typescript/type-narrowing.md` — discriminated union patterns.
- `skills/typescript/remove-any.md` — eliminating implicit `any` in domain types.
