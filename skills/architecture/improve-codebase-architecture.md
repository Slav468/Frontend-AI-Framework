---
name: improve-codebase-architecture
description: Analyze codebase structure to identify coupling, fragile modules, and architectural debt — provides actionable refactoring guidance before major changes.
tier: extended
source: obra/superpowers
license: unknown - verify
modified: 2026-10-31
tags: [architecture, refactoring, coupling, analysis]
categories: [architecture, development]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
    - '**/*.{ts,tsx,jsx,js,css,scss}'
alwaysApply: false
anti-patterns:
    - 'Do NOT refactor without first understanding the current architecture and dependencies.'
    - 'Do NOT make sweeping changes without a migration plan and rollback strategy.'
    - 'Do NOT ignore test coverage when modifying core architectural components.'
examples:
    - label: 'Identify tightly coupled modules'
      input: 'Analyze the payment processing module for architectural issues'
      output: 'Found circular dependency between PaymentService and OrderService. Recommend extracting shared interfaces.'
---

# Improve Codebase Architecture

## Purpose

Before undertaking significant refactoring or new feature development, analyze the existing codebase structure
to identify architectural problems: tight coupling, fragile modules, circular dependencies, and areas that resist change.

## When To Use

- Planning a major refactoring or architectural migration
- New features frequently break existing functionality
- Onboarding to a legacy codebase
- Preparing for team scaling or module extraction

## Workflow

1. **Map the architecture** — Identify modules, their boundaries, and dependency directions
2. **Detect coupling** — Find circular dependencies, god classes, and leaky abstractions
3. **Assess change impact** — Simulate proposed changes to estimate blast radius
4. **Prioritize fixes** — Rank issues by risk, frequency of change, and business impact
5. **Create migration plan** — Define incremental steps with validation at each stage

## Key Metrics to Evaluate

- **Afferent/Efferent coupling** — Who depends on this, what does it depend on?
- **Instability** — Ratio of outgoing to total dependencies
- **Abstractness** — Ratio of abstract to concrete classes
- **Distance from main sequence** — Balance between abstractness and instability

## Anti-patterns

- Do NOT refactor without first understanding the current architecture and dependencies
- Do NOT make sweeping changes without a migration plan and rollback strategy
- Do NOT ignore test coverage when modifying core architectural components

## Checkpoints

- [ ] Current architecture is mapped (components, modules, data flow)
- [ ] Coupling hotspots are detected (circular deps, shared globals)
- [ ] Impact of each refactor is assessed (blast radius)
- [ ] Fixes are prioritized by effort vs. improvement
- [ ] Migration plan is incremental — no big-bang refactors
- [ ] Quality metrics (lint, cyclomatic complexity, coverage) are baselined

## Done-when

- Refactoring plan is defined with clear, ordered steps
- Migration path supports incremental rollout
- Quality metrics show measurable improvement over baseline
- Technical debt items are documented

## Combines With

- `architecture/analyze-project` for initial project assessment
- `architecture/split-feature` for breaking down monolithic features
- `architecture/reduce-coupling` for targeted decoupling strategies
- `testing/test-strategy` to ensure safety net during refactoring
