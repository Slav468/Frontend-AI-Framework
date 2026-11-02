---
name: tdd
description: Test-Driven Development workflow — write a failing test first, then implement the minimal code to pass, then refactor. Ensures test coverage and design quality from the start.
tier: extended
source: obra/superpowers
license: unknown - verify
modified: 2026-10-31
tags: [tdd, testing, development, workflow, bdd]
categories: [behavior, testing, development]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
    - '**/*.{ts,tsx,jsx,js,css,scss}'
alwaysApply: false
anti-patterns:
    - 'Do NOT write implementation before the test — the test defines the API.'
    - "Do NOT skip the refactor step — it's where design improvements happen."
    - 'Do NOT test implementation details — test behavior and outcomes.'
examples:
    - label: 'TDD cycle for a new function'
      input: 'Need a function to calculate cart total with discounts'
      output: "1. Write test: expect(calculateTotal(items, discount)).toBe(expected)\n2. Run test — fails\n3. Implement minimal calculateTotal\n4. Run test — passes\n5. Refactor for clarity/performance\n6. Run test — still passes"
---

# Test-Driven Development (TDD)

## Purpose

Enforce a disciplined development cycle where tests drive implementation. Write a failing test first, make it pass with minimal code,
then refactor. This ensures 100% test coverage for new code and often leads to better API design.

## When To Use

- Building new features with clear requirements
- Bug fixes (write a regression test first)
- Critical business logic where correctness is paramount
- When API design needs to be discovered through usage

## The TDD Cycle (Red-Green-Refactor)

### Red — Write a Failing Test

- Define the expected behavior before implementation
- Test should be specific, readable, and fast
- Run the test and confirm it fails for the right reason

### Green — Make It Pass

- Write the _minimum_ code to satisfy the test
- Avoid premature optimization or generalization
- Focus on correctness, not elegance

### Refactor — Improve Design

- Clean up code while keeping tests green
- Remove duplication, improve naming, extract abstractions
- Run tests after each small change

## Best Practices

- **Test behavior, not implementation** — Tests should survive refactoring
- **One assertion per test** — Easier to diagnose failures
- **Fast tests** — Keep unit tests under 10ms each
- **Isolate dependencies** — Use mocks/stubs for external systems
- **Descriptive names** — `shouldCalculateTotalWithDiscount` not `testCalculateTotal`

## Anti-patterns

- Do NOT write implementation before the test — the test defines the API
- Do NOT skip the refactor step — it's where design improvements happen
- Do NOT test implementation details — test behavior and outcomes
- Do NOT write tests for trivial getters/setters — test logic

## Checkpoints

- [ ] Test is written first and fails for the right reason (Red)
- [ ] Implementation is minimal — just enough to pass the test (Green)
- [ ] Code is refactored while keeping tests green
- [ ] Test names are descriptive of behavior, not implementation
- [ ] Edge cases and error paths are covered
- [ ] Tests are fast and isolated (no external dependencies)

## Done-when

- New code has 100% test coverage
- All existing tests still pass
- API design was driven by tests
- No implementation logic exists without a corresponding test

## Combines With

- `testing/test-strategy` for overall testing approach
- `testing/component-testing` for React component TDD
- `testing/mock-boundaries` for dependency isolation
- `behavior/test-driven` for behavior-focused TDD
