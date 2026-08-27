---
name: Authentication
type: playbook
version: 0.7.0
---

# Authentication

## Purpose

Implement secure authentication with session management, protected routes, validation, and failure handling.

## Scope

Define the user outcome, technical boundary and non-goals before implementation.

## Discovery

1. Inspect the existing architecture and related features.
2. Identify reusable components, hooks, services, types and utilities.
3. Identify data ownership and state boundaries.
4. Identify functional states and edge cases.
5. Identify accessibility, security, performance and SEO constraints.

## Design

1. Define feature boundaries.
2. Define state ownership.
3. Define API and domain contracts.
4. Define component composition.
5. Define validation and error behavior.
6. Define the relevant test strategy.

## Implementation

1. Build the smallest coherent vertical slice.
2. Reuse established project conventions.
3. Separate business logic from presentation where appropriate.
4. Implement relevant loading, empty, error and success states.
5. Preserve responsive and accessible behavior.
6. Avoid unrelated refactoring.

## Verification

Check:

- functional behavior;
- TypeScript safety;
- lint/build/test checks;
- accessibility;
- responsive behavior;
- error handling;
- security boundaries;
- performance impact.

## Final Review

Look for:

- duplication;
- hidden coupling;
- unnecessary abstraction;
- accidental behavior changes;
- unnecessary dependencies;
- missing edge cases;
- unrelated modifications.

## Completion Criteria

The scenario works end-to-end, follows project architecture, passes relevant validation and has no known blocking regressions.
