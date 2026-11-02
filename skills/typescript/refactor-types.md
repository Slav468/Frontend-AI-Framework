---
name: Refactor Types
description: Restructure a type layer without runtime change — dedupe parallel shapes, derive from sources, re-home misplaced types — with the compiler as the safety net.
tags:
    - typescript
tier: extended
---

# Refactor Types

Type refactors are safe when done in the right order: the compiler finds
every consumer. The failure mode is editing types one file at a time until
half the repo is `any`.

## When To Use

- The same entity is declared in 3+ files with drift.
- Types live in the wrong homes (component files, near usage), or mirror
  schemas by hand.

## Method

1. **Pick the source of truth per domain**: schema-derived
   (`typescript/api-contracts`), a single domain `types.ts`, or generated —
   then derive everything else (`Pick`/`Omit`/`infer`). Parallel
   hand-written shapes get deleted, not aligned.
2. **Compile-driven, whole-domain commits**: change the source type, fix
   every red file the compiler reports — not just the convenient ones. A
   type change with silent `any`-falls is a regression.
3. **Re-home with re-exports**: move types to their layer
   (`shared/types`, domain folder) and re-export temporarily from the old
   location; remove the re-export shim in a follow-up commit so imports
   migrate traceably.
4. **No widening to green**: when fixing errors, the temptation is `any` or
   optional-everything. If the compiler says a field is missing, the
   runtime data may be missing too — verify against reality, then decide
   (`?` or a default), don't silence.
5. **Names carry meaning**: rename during the move when the name lies
   (`UserData` with 14 optional fields → split by use case). Renames are
   mechanical for the compiler (rename symbol, not find-replace).

## Checkpoints

- Post-refactor: no parallel duplicates; single derivation chain per type.
- Strict compile passes with zero new escapes; consumers import from the
  new home.

## Done-when

- The domain has one source-of-truth type with derived variants, all
  consumers compile under strict mode, and the diff introduces no new
  `any`/casts.
