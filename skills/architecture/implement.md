---
name: Implement
description: Translate a design or specification into working code. Provides implementation guidance, component structure, and ensures code follows team conventions and
best practices.
tier: extended
tags:
  - implementation
  - coding
  - development
  - typescript
  - react
category: architecture
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/a11y.yml]
globs:
  - '**/*.{ts,tsx,jsx,js,css,scss,md}'
alwaysApply: false
anti-patterns:
  - 'Do NOT implement business logic in presentation components.'
  - 'Do NOT skip the test-writing step — tests verify the implementation.'
  - 'Do NOT add console.log statements in production code.'
  - 'Do NOT skip linting and type checking before committing.'
examples:
  - label: 'Implement a React component from Figma design'
    input: 'Figma design for a card component with title, description, and action button'
    output: 'Typed React component with proper props interface, accessibility attributes, and unit tests'
---

# Implement

## Purpose

Translate a design or specification into working, maintainable code. Provides implementation guidance, component structure, and ensures the code follows team conventions
and best practices.

## When To Use

- Converting Figma designs or specs into TypeScript/React code
- Ensuring code follows team conventions and best practices
- Establishing a new feature from a design specification
- Implementing components with proper typing and accessibility

## Method

1. **Review the design specification** — Understand requirements, component structure, and state management needs
2. **Identify component structure** — Break down into reusable components with clear props interfaces
3. **Implement following conventions** — Follow team coding standards, typing practices, and file organization
4. **Write tests** — Cover implementation with unit tests (target >90% coverage)
5. **Run verification** — Linting, type checking, and accessibility basics
6. **Verify accessibility** — Keyboard focus, color contrast, ARIA attributes

## Checkpoints

- Component renders correctly with the designed markup
- TypeScript types are complete and no `any` types used unnecessarily
- All unit tests pass (>90% coverage)
- Linting passes with no errors
- Accessibility fundamentals verified (keyboard focus, color contrast)
- Component follows the team's coding conventions
- Performance basic checks pass (no infinite renders, memo where needed)

## Done-when

- Component renders correctly with the designed markup
- TypeScript types are complete and no `any` types used unnecessarily
- All unit tests pass (>90% coverage)
- Linting passes with no errors
- Accessibility fundamentals verified (keyboard focus, color contrast)
- Component follows the team's coding conventions
- Performance basic checks pass (no infinite renders, memo where needed)

## See also

- `skills/architecture/create-feature.md` — Feature creation workflow
- `skills/react/create-component.md` — Component creation patterns
- `skills/testing/component-testing.md` — Component testing
- `skills/accessibility/implementation.md` — Accessibility implementation
