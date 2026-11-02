---
name: To Spec
description: Translates a task description or requirements into a formal specification. Helps clarify what needs to be built, with acceptance criteria and defined boundaries so the AI agent has a clear scope.
tier: core
tags:
    - specification
    - requirements
    - clarification
category: context
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/markdown.yml]
globs:
    - '**/*.{md,txt}'
alwaysApply: false
anti-patterns:
    - 'Do NOT leave scope ambiguous — undefined boundaries cause scope creep.'
    - 'Do NOT skip acceptance criteria — untestable requirements cannot be verified.'
    - 'Do NOT omit out-of-scope items — explicit exclusions prevent ambiguity.'
examples:
    - label: 'User authentication spec'
      input: 'Add user authentication to the app'
      output: 'Spec: OAuth2 + JWT, out of scope (password reset UI, social login), acceptance criteria defined'
---

# To Spec

## Purpose

Translate a task description or requirements into a formal specification with clear scope, acceptance criteria, and boundaries.

## When To Use

- Starting a new feature or project with unclear scope
- When you need to formalize requirements before implementation
- To ensure the AI agent has a clear understanding of what to build
- When you want to prevent scope creep or misunderstandings

## Method

1. **Clarify the scope** — Define what is in and out of bounds for the implementation
2. **Define acceptance criteria** — Create clear, testable criteria that determine when the task is complete
3. **Structure the specification** — Organize requirements in a clear, actionable format
4. **Identify boundaries** — Make explicit what the AI agent should and should not do

## Output Includes

- Formal specification document with clear scope
- Acceptance criteria for each feature/requirement
- In-scope and out-of-scope boundaries
- Prioritized feature list
- Clear guidance for the AI agent on what to build

## Checkpoints

- Scope is clearly defined (in-scope and out-of-scope)
- Acceptance criteria are testable and measurable
- Specification is structured and actionable
- Boundaries are explicit
- Guidance for the AI agent is clear

## Done-when

- Formal specification document is created
- Acceptance criteria are defined for each feature
- In-scope and out-of-scope boundaries are explicit
- Prioritized feature list is provided
- AI agent has clear guidance on what to build and what not to build

## See also

- `skills/context/grill-with-docs.md` — Plan verification
- `skills/context/to-tickets.md` — Spec to tickets
- `skills/planning/writing-plans.md` — Implementation plans
