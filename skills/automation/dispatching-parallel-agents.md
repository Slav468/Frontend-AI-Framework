---
name: dispatching-parallel-agents
description: Dispatch multiple independent sub-agents in parallel for separable work, then aggregate and verify results. Use when tasks have low interdependency and can run concurrently.
tier: extended
tags:
    - parallel-agents
    - dispatch
    - subagents
    - concurrency
    - orchestration
category: automation
allowed-tools: [browser-use, cline]
composes: [rules/*/planning.yml]
requires: [rules/*/general.yml]
globs:
alwaysApply: false
anti-patterns:
    - "Do NOT dispatch agents for tightly coupled tasks — they'll conflict."
    - 'Do NOT skip aggregation — verify all sub-task outputs before completion.'
    - 'Do NOT spawn unlimited agents — resource constraints exist.'
    - 'Do NOT delegate without clear success criteria and acceptance tests.'
examples:
    - label: 'Feature with parallel sub-tasks'
      input: 'Build checkout flow: cart API, UI components, payment integration, email confirmation'
      output: '4 agents dispatched in parallel (cart API, UI, payments, email), results aggregated, integration tests run, all verified'
---

# Dispatching Parallel Agents

Dispatch multiple independent sub-agents in parallel for separable work, then aggregate and verify results. Use when tasks have low interdependency and can run concurrently.

## When To Use

- Large features with clear, separable components
- Multi-disciplinary work (frontend, backend, design, docs)
- Tasks requiring different expertise areas
- Tasks with low interdependency — can run without blocking each other
- When single-agent context window is insufficient

## When NOT To Use

- Tightly coupled tasks — agents will conflict on shared files
- Sequential dependencies — task B needs task A's output first
- Simple tasks — overhead of dispatching isn't worth it
- When context synchronization is critical — stale context causes merge conflicts

## Method

### Step 1: Decompose into Independent Sub-tasks

Break the work into sub-tasks that meet these criteria:

- **Single responsibility** — one clear outcome per sub-task
- **Minimal dependencies** — can complete independently without waiting
- **Testable** — clear acceptance criteria for each
- **Right-sized** — 1-4 hours of focused work per agent

### Step 2: Define Shared Context

Create a shared context file so all agents work from the same baseline:

```yaml
# .faif/subagent-context.yml
project: '<project-name>'
shared:
    types: '<path-to-shared-types>'
    api-contract: '<path-to-api-contracts>'
    design-tokens: '<path-to-design-tokens>'
subtasks:
    - id: '<subtask-id>'
      agent: '<agent-role>'
      depends-on: []
      deliverables: ['<file1>', '<file2>']
```

### Step 3: Dispatch Agents in Parallel

For each independent sub-task, dispatch a subagent with:

- A focused, well-scoped task description
- The relevant skills loaded for their domain
- The shared context file
- Clear success criteria and acceptance tests
- A deadline or check-in point

### Step 4: Monitor and Coordinate

- Track progress — heartbeat, blockers, completion signals
- Resolve conflicts — escalate to orchestrator when agents conflict
- Synchronize context — ensure agents aren't working from stale information

### Step 5: Aggregate and Verify

Collect all sub-task outputs:

1. **Verify each sub-task** — acceptance criteria met, tests pass
2. **Integrate components** — combine all deliverables into a coherent whole
3. **Run cross-cutting tests** — integration tests across sub-task boundaries
4. **Final quality gate** — type check, lint, full test suite
5. **Report results** — summary of what was done, any issues found

## Coordination Mechanisms

### Shared Context

- Structured handoffs — defined input/output contracts between agents
- Progress signals — heartbeat, blockers, completion
- Conflict resolution — escalation to orchestrator
- Shared artifacts — monorepo, shared packages, API contracts

### Communication Protocol

Each agent reports:

- What they're working on
- What's blocked and why
- What's complete and where to find it
- Any changes to shared interfaces

## Quality Gates for Sub-agents

Each sub-task must pass:

1. **Local tests** — unit/integration tests for the sub-task
2. **Type-check** — no TypeScript errors
3. **Lint** — code style compliance
4. **Contract compliance** — matches shared API contracts

Orchestrator runs:

1. **Integration tests** — cross-sub-task flows
2. **E2E tests** — full user journeys
3. **Visual regression** — UI consistency
4. **Performance** — bundle size, load times

## Checkpoints

- [ ] Sub-tasks decomposed with clear boundaries and minimal dependencies
- [ ] Shared context defined and distributed to all agents
- [ ] All agents dispatched with focused tasks and success criteria
- [ ] Progress monitored and conflicts resolved
- [ ] All sub-task outputs verified (tests, type-check, lint)
- [ ] Integration tests pass across sub-task boundaries
- [ ] Final quality gate passes
- [ ] Results aggregated and reported

## Done-when

- All dispatched agents have completed their sub-tasks
- All sub-task outputs verified against acceptance criteria
- Integration tests pass
- Final quality gate passes
- Results reported to human partner

## See also

- `automation/subagent-driven-development.md` — sub-agent orchestration model
- `automation/executing-plans.md` — native sequential execution
- `planning/writing-plans.md` — create plans for parallel execution
- `quality/verification-before-completion.md` — quality gate after aggregation
    - '\*_/_.{ts,tsx,jsx,js,css,scss,md,mdx}'
