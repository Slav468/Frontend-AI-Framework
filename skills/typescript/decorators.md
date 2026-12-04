---
name: TypeScript Decorators
description: TypeScript decorators — kinds and signatures, factories, evaluation order, metadata reflection, and the legacy-vs-stage-3 decision.
tier: extended
tags:
  - typescript
  - architecture
---

# TypeScript Decorators

Decorators wrap classes, methods, accessors, properties and parameters with
declarative behavior: logging, validation, DI registration, serialization.
The skill is using them where they beat plain composition — and knowing the
legacy/stage-3 split.

## When To Use

- Cross-cutting class-level concerns in decorator-native stacks (NestJS,
  TypeORM, class-validator, Angular, Vue class components in legacy code) or
  designing a decorator-based API inside an existing decorated codebase. Not
  for: one-off wrapping — use a higher-order function.

## The mechanics that matter

- **Kinds and signatures**: each kind receives specific args —
  class `(target)`, method `(target, key, descriptor)`, accessor
  `(target, key, descriptor)`, property `(target, key)` (legacy), parameter
  `(target, key, index)`. Method decorators mutate/replace the descriptor
  (`value`, `writable`, `get`/`set`); that is the whole mechanism.
- **Factories**: `@log({ verbose: true })` is `log(opts)` returning the
  decorator. Every configurable decorator is a factory; the bare decorator is
  the factory called with defaults.
- **Evaluation order**: decorators evaluate bottom-up (factory calls,
  top-down in newer specs), apply bottom-up per member; class decorators run
  last, after all member decorators. Order-dependent pairs (e.g.
  `@Transactional` + `@Log`) must be documented — silent order sensitivity is
  a bug farm.
- **Metadata**: `emitDecoratorMetadata` + `reflect-metadata` enable design-
  time type info at runtime (DI containers, validators). It is a
  legacy-decorator feature — stage-3 decorators dropped automatic metadata;
  plan explicit registration instead.
- **Stage-3 vs legacy (TS 5+)**: `experimentalDecorators: false` gives the
  ECMAScript standard decorators — different signatures (accessor-based,
  `addInitializer`), no parameter decorators, no `emitDecoratorMetadata`.
  Frameworks built on legacy decorators (NestJS/TypeORM/Angular) still need
  `experimentalDecorators: true`. The tsconfig choice is a project-wide ADR —
  mixing mental models across files is forbidden.

## Rules

- Decorators do one declarative thing; a decorator reading app state or
  doing I/O with no teardown is a hidden dependency — inject it.
- Wrapped methods preserve signature and error behavior (call through,
  `apply(this, args)`); decorators that swallow or reshape errors document
  it (`skills/typescript/type-safe-errors`).
- Parameter decorators are only available in the legacy implementation — do
  not design new APIs around them outside legacy-framework codebases.
- Every custom decorator has a unit test: applied effect, factory options,
  and interaction with a second decorator on the same member.

## Checkpoints

- tsconfig decorator mode matches the framework's expectation (legacy vs
  stage-3) and is stated in one place.
- Order-sensitive decorator stacks documented at the point of use.
- Metadata usage (`reflect-metadata`) justified; polyfill imported exactly
  once at the entry point.

## Done-when

- Decorators follow the project's chosen spec (legacy/stage-3) consistently,
  each is a testable single-purpose factory, evaluation order dependencies
  are documented, and plain composition was considered and rejected.

Source material: [Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru) (MIT), adapted.
