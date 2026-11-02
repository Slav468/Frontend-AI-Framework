---
name: Api Migration
description: Migrate an existing integration to a new client/transport/version without breaking callers — strangler order, dual-run checks, rollback plan.
tier: extended
tags:
    - api
category: api
allowed-tools: [browser-use, cline]
composes: [rules/*/api.yml]
requires: [rules/*/general.yml]
anti-patterns:
---

# Api Migration

Move consumers from one API surface to another (new client lib, new endpoint
version, fetch → service layer) one module at a time, keeping the app working
at every commit.

## When To Use

- The backend ships a new API version and the old one is deprecated.
- The team decides to replace an ad-hoc fetch approach with the project
  service pattern (`templates/api/service.md`, `snippets/api-service.ts`).
- Switching data layer (e.g. raw fetch → TanStack Query, REST → tRPC).

## Method

1. **Inventory**: list every call site of the old surface (grep the client,
   not memory). Count them — this is the migration size.
2. **Order by blast radius**: start with low-traffic, low-complexity call
   sites; keep auth/payment flows last. Never migrate everything in one PR.
3. **Dual-run where risk is high**: call new + old, log divergence, compare
   payloads before deleting the old path. Remove the old one only after the
   comparison is clean in production.
4. **Preserve the contract**: new calls produce the same normalized errors
   (`snippets/api/normalize-error.ts`) and the same UI behavior on failure;
   a migration that silently changes error handling is a behavior change.
5. **Delete, don't strand**: after the last call site moves, delete the old
   client/helpers in the same change set. Dead endpoints outlive their owners.
6. **Types, mocks and tests move with the call site**: shared response types,
   MSW/handlers and contract tests updated in the same PR — green tests still
   exercising the old surface prove nothing about the new one.

## Checkpoints

- Inventory of call sites exists and the migration order is deliberate.
- Error normalization and cancellation semantics are preserved per module.
- Each PR is a small, revertable step; old surface fully deleted at the end.
- Types, mocks and tests migrated alongside their call sites.

## Done-when

- Zero references to the old surface remain, build/tests green, and one
  rollback point (revert of the final deletion PR) is identified.
