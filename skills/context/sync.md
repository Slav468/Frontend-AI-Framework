---
name: Context Synchronization
description: Keep project context (stack, decisions, conventions) current — update when stack changes, decisions are made, or conventions drift.
tier: core
tags:
  - context
---

# Context Synchronization

Context rots. Every dependency upgrade, architectural decision, or convention change must update the living documentation, or it becomes fiction.

## When To Use

- After adding/removing a dependency.
- After an architectural decision (ADR).
- When a new convention is established.
- Before onboarding a new contributor.
- Quarterly audit.

## What to Sync

| File                          | Triggers                                                 |
| ----------------------------- | -------------------------------------------------------- |
| `context/stack.md`            | Dependency add/remove, framework upgrade, tooling change |
| `context/decisions.md`        | Any ADR written (see `docs/adr/`)                        |
| `context/conventions.md`      | New lint rule, component pattern, state approach         |
| `context/stack.md` (versions) | `package.json` changes, lockfile updates                 |

## Method

### 1. Detect drift

```bash
# Compare package.json vs documented stack
diff <(cat package.json | jq -r '.dependencies + .devDependencies | keys[]') \
     <(grep -E '^\s+-[^:]+' context/stack.md | sed 's/^\s+- //')

# Check if ADRs are reflected
ls docs/adr/ | wc -l  # should match decisions.md count
```

### 2. Update atomically

When you change something, update the context **in the same PR**:

```markdown
# PR: Add TanStack Query

## Changes

- Add @tanstack/react-query@5
- Add QueryProvider to root layout

## Context updates

- context/stack.md: add "@tanstack/react-query" to Data Fetching section
- context/conventions.md: add "Data fetching: TanStack Query (server state), Server Actions (mutations)"
```

### 3. Automate where possible

In FAIF-managed projects, `/sync-context` does the drift pass: it re-checks
the context files against the repository and reports what moved. Wire the
same idea into the project's own tooling where it exists — a drift check is
just a diff between what `package.json` (or the equivalent manifest) says and
what `context/stack.md` claims:

- All deps in `package.json` listed in `context/stack.md`
- All ADRs in `docs/adr/` referenced in `context/decisions.md`
- No deprecated conventions still documented

### 4. Quarterly audit

- Review `context/` files for accuracy.
- Remove deprecated conventions.
- Consolidate duplicate decisions.
- Verify version numbers match `package.json`.

## Triggers (do not forget)

| Action                | Required context update            |
| --------------------- | ---------------------------------- |
| `npm install <pkg>`   | `context/stack.md` + versions      |
| `npm uninstall <pkg>` | Remove from `context/stack.md`     |
| Write ADR             | Append to `context/decisions.md`   |
| New lint rule         | Update `context/conventions.md`    |
| New component pattern | Update `context/conventions.md`    |
| Framework upgrade     | Update `context/stack.md` versions |

## Checkpoints

- [ ] `context/stack.md` matches `package.json` (deps + versions).
- [ ] `context/decisions.md` references all ADRs.
- [ ] `context/conventions.md` reflects current lint/component/data patterns.
- [ ] No deprecated tools/conventions still documented.
- [ ] Context check script passes in CI.

## Done-when

- Context files are accurate enough that a new contributor trusts them.
- CI fails on context drift (via `context:check`).
