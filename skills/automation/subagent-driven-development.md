---
name: subagent-driven-development
description: Sub-agent orchestration — decompose complex tasks into independent sub-tasks, delegate to specialized agents, coordinate execution, and aggregate results with quality gates.
tier: extended
source: unknown
license: unknown - verify
modified: 2026-10-31
tags: [subagents, orchestration, delegation, multi-agent, workflow, parallelization]
categories: [automation, agent-work, workflow]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
    - '**/*.{ts,tsx,jsx,js,css,scss,md,mdx,yaml,yml}'
alwaysApply: false
anti-patterns:
    - 'Do NOT delegate without clear success criteria and acceptance tests.'
    - 'Do NOT spawn unlimited agents — resource constraints exist.'
    - 'Do NOT skip aggregation — verify all sub-task outputs before completion.'
examples:
    - label: 'Build a feature with sub-agents'
      input: 'Implement user dashboard with analytics, settings, notifications'
      output: "1. Planner agent: break into 3 sub-tasks\n2. Agent A: analytics components + tests\n3. Agent B: settings page + tests\n4. Agent C: notifications + tests\n5. Orchestrator: integrate, run e2e, verify"
---

# Sub-Agent Driven Development

## Purpose

Decompose complex work into independent sub-tasks, delegate to specialized agents (or AI instances), coordinate parallel execution, and aggregate results with verification.
Enables parallelization, specialization, and scalability beyond single-agent capacity.

## When To Use

- Large features with clear, separable components
- Multi-disciplinary work (frontend, backend, design, docs)
- Tasks requiring different expertise areas
- When single-agent context window is insufficient
- Parallelizable work with low interdependency

## Orchestration Model

### 1. Planning Agent (Orchestrator)

- Analyzes the request
- Decomposes into independent sub-tasks
- Defines success criteria for each
- Creates coordination plan

### 2. Specialist Agents (Workers)

- Each receives a focused, well-scoped task
- Has relevant skills loaded
- Works independently with own context
- Reports progress and results

### 3. Aggregation Agent (Reviewer)

- Collects all sub-task outputs
- Verifies against success criteria
- Integrates components
- Runs cross-cutting tests
- Final quality gate

## Task Decomposition Principles

### Good Sub-task Boundaries

- **Single responsibility** — One clear outcome
- **Minimal dependencies** — Can complete independently
- **Testable** — Clear acceptance criteria
- **Right-sized** — 1-4 hours of focused work

### Example Decomposition

```text
Feature: E-commerce Checkout Flow
├── Sub-task 1: Cart API + types (backend)
├── Sub-task 2: Checkout UI components (frontend)
├── Sub-task 3: Payment integration (Stripe)
├── Sub-task 4: Order confirmation email (backend)
├── Sub-task 5: E2E test scenarios (testing)
└── Sub-task 6: Documentation + README (docs)
```

## Coordination Mechanisms

### Shared Context

```yaml
# .faif/subagent-context.yml
project: 'ecommerce-checkout'
shared:
    types: 'packages/shared/types'
    api-contract: 'packages/api/contracts/checkout.yaml'
    design-tokens: 'packages/design/tokens'
subtasks:
    - id: 'cart-api'
      agent: 'backend-engineer'
      depends-on: []
      deliverables: ['src/api/cart.ts', 'tests/cart.test.ts']
    - id: 'checkout-ui'
      agent: 'frontend-engineer'
      depends-on: ['cart-api'] # Needs types
      deliverables: ['src/components/checkout/', 'stories/']
```

### Communication Protocol

- **Structured handoffs** — Defined input/output contracts
- **Progress signals** — Heartbeat, blockers, completion
- **Conflict resolution** — Escalation to orchestrator
- **Shared artifacts** — Monorepo, shared packages, API contracts

## Quality Gates for Sub-agents

Each sub-task must pass:

1. **Local tests** — Unit/integration tests for the sub-task
2. **Type-check** — No TypeScript errors
3. **Lint** — Code style compliance
4. **Contract compliance** — Matches shared API contracts

Orchestrator runs:

1. **Integration tests** — Cross-sub-task flows
2. **E2E tests** — Full user journeys
3. **Visual regression** — UI consistency
4. **Performance** — Bundle size, load times

## Anti-patterns

- Do NOT delegate without clear success criteria and acceptance tests
- Do NOT spawn unlimited agents — resource constraints exist
- Do NOT skip aggregation — verify all sub-task outputs before completion
- Do NOT create tight coupling between sub-tasks — defeats parallelization
- Do NOT ignore context synchronization — stale context causes conflicts

## Checkpoints

- [ ] Sub-tasks have clear, testable success criteria defined
- [ ] Dependency graph is acyclic — no circular waits between sub-tasks
- [ ] Each sub-agent receives a focused, well-scoped task
- [ ] Progress signals (heartbeat, blockers, completion) are defined
- [ ] Aggregation step collects and validates all sub-task outputs
- [ ] Cross-cutting integration tests pass after aggregation

## Done-when

- All sub-tasks are completed with verified outputs
- Success criteria are met for every deliverable
- Integration and E2E tests pass on the aggregated result
- No sub-agent output was silently dropped
- Orchestration log shows all handoffs and quality gates

## Combines With

- `automation/handoff` for agent-to-agent context transfer
- `automation/triage` for task routing to appropriate agents
- `planning/to-tickets` for decomposing to trackable work items
- `behavior/incremental-delivery` for phased sub-agent delivery
- `context/sync` for keeping sub-agent contexts aligned
