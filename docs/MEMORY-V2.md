# FAIF v2 Memory System

FAIF v2 now includes a lightweight, deterministic project-memory layer. It is intentionally file-based: Markdown/YAML metadata first, retrieval by metadata and lexical
relevance, with no vector database required.

## Goals

- remember project-specific facts without polluting the global framework;
- preserve architectural decisions and lessons separately;
- retrieve only memory relevant to the current task;
- attach confidence, scope and priority to memories;
- prevent one project's lessons from becoming global rules;
- keep memory auditable and human-readable.

## Memory layout

```text
memory/
├── project/
│   ├── project.md
│   ├── architecture.md
│   ├── conventions.md
│   ├── dependencies.md
│   ├── constraints.md
│   └── known-issues.md
├── decisions/
│   └── ADR-*.md
├── lessons/
│   └── LESSON-*.md
└── history/
    └── task-*.md
```

## Memory record

Every durable memory should use frontmatter similar to:

```yaml
---
id: MEM-001
type: convention
scope: project
priority: high
confidence: high
status: active
tags:
    - react
    - state
---
Use Zustand for client state in this project.
```

## Lifecycle

```text
Observe
  ↓
Candidate memory
  ↓
Classify
  ↓
Check duplicates/conflicts
  ↓
Assign scope + confidence + priority
  ↓
Store
  ↓
Retrieve when relevant
  ↓
Validate against current project
  ↓
Update / merge / archive
```

An agent should not convert every failed attempt into a permanent rule.

## Scope

- `global` — framework-wide knowledge; use sparingly.
- `organization` — shared engineering policy.
- `project` — current repository conventions and constraints.
- `feature` — one bounded feature/domain.
- `task` — temporary information for one task.

Project and feature memories must not be promoted to global knowledge automatically.

## Confidence

```text
low     → observation, weak evidence
medium  → repeated or validated observation
high    → confirmed convention, decision, or repeated evidence
```

Low-confidence memories should influence suggestions but should not override explicit project constraints.

## Precedence

When memories conflict, use this order:

```text
User instruction
  ↓
Project constraints
  ↓
Accepted ADR
  ↓
High-confidence project memory
  ↓
Project conventions
  ↓
General FAIF knowledge
  ↓
Agent preference
```

## Retrieval

The router should query memory after Task Model and Repository Intelligence are available:

```text
Task
 ↓
Task Model
 ↓
Repository Intelligence
 ↓
Memory query
 ↓
Rank by relevance + scope + confidence + priority
 ↓
Top N memories
 ↓
Context Engine
```

Default retrieval is intentionally small. `config/memory-v2.json` limits the default result set to 8 records and ignores weak matches below the minimum score.

## Automatic vs approved memory

### Safe for automatic capture

- dependency facts;
- stable project conventions;
- confirmed known issues.

### Approval recommended

- architecture decisions;
- security constraints;
- new project-wide rules;
- changes that affect future agent behavior globally.

## Memory maintenance

Future iterations should add a garbage-collection pass for:

- duplicates;
- stale dependencies;
- contradictory records;
- obsolete lessons;
- low-confidence records with no supporting evidence.

## Design principle

Memory is not another knowledge catalog. It is a **small project-specific state layer** that tells the agent what is true here, what was decided here, and what was
learned here.
