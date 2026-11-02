---
name: Architectural Decision Making
description: Make and record architectural decisions with ADRs — context, options, trade-offs, and consequences explicit, never implicit.
tier: core
tags:
    - context
    - architecture
---

# Architectural Decision Making

"If it's not written down, it didn't happen." Every significant choice — framework, library, pattern, convention — gets an ADR (Architecture Decision Record).

## When To Use

- Choosing a framework, library, or major pattern.
- Changing a convention (state, data, styling, component).
- Introducing a new dependency with architectural impact.
- Resolving a trade-off with no clear winner.

## The ADR Format

```markdown
# ADR-NNN: <Short Title>

## Status

Proposed | Accepted | Superseded by ADR-NNN

## Context

What is the problem? What constraints exist? What triggered this decision?

## Decision

What did we choose? Be specific.

## Options Considered

| Option | Pros | Cons |
| ------ | ---- | ---- |
| A      | ...  | ...  |
| B      | ...  | ...  |

## Consequences

- **Positive:** ...
- **Negative:** ...
- **Risks:** ...
- **Migration:** (if replacing existing)

## Related

- ADR-NNN (supersedes)
- ADR-NNN (related)
```

## When to Write an ADR

| Write ADR                                   | Don't Write ADR                  |
| ------------------------------------------- | -------------------------------- |
| New framework (Next.js → Astro)             | Adding a utility lodash function |
| State management change (Context → Zustand) | Updating lodash version          |
| Data layer change (REST → GraphQL)          | Adding a UI component            |
| Styling approach (CSS → Tailwind)           | Fixing a bug                     |
| Auth strategy (JWT → session)               | Refactoring within same pattern  |

## Example: State Management

```markdown
# ADR-003: Client State Management

## Status

Accepted

## Context

App has grown; React Context + useReducer causes re-renders on unrelated state changes. Need fine-grained reactivity without prop drilling.

## Decision

Adopt Zustand for global client state. Keep React Context only for truly global, rarely-changing data (theme, auth).

## Options Considered

| Option        | Pros                                        | Cons                               |
| ------------- | ------------------------------------------- | ---------------------------------- |
| Redux Toolkit | Powerful, devtools, opinionated             | Boilerplate, overkill for our size |
| Zustand       | Tiny, hooks-based, no providers, TypeScript | Less opinionated, team must learn  |
| Jotai         | Atomic, React-ish                           | Newer, smaller ecosystem           |
| Keep Context  | No new dep                                  | Perf issues persist                |

## Consequences

- **Positive:** Fine-grained subscriptions, no provider wrapper, great TS, ~1KB.
- **Negative:** Team must learn patterns; no built-in devtools (use Zustand devtools middleware).
- **Migration:** Incremental — new features use Zustand; migrate Context pieces over time.

## Related

- ADR-001 (React 18 + Server Components)
```

## Process

1. **Propose** — create ADR in `docs/adr/NNN-title.md` with `Status: Proposed`.
2. **Discuss** — link in PR, get team input (async or sync).
3. **Decide** — update status to `Accepted` or `Rejected`.
4. **Record** — add to `context/decisions.md` with one-line summary.
5. **Implement** — code changes reference the ADR number.

## Rules

- **No decision without an ADR** if it affects architecture/conventions.
- **ADRs are immutable once Accepted** — supersede with a new ADR, never edit old.
- **Context is updated in the same PR** — `context/decisions.md` gets the one-liner.
- **Rejected ADRs stay** — they document what was considered and why not.

## Checkpoints

- [ ] Every architectural decision has an ADR in `docs/adr/`.
- [ ] ADR status is `Accepted` or `Rejected` (never `Proposed` after decision).
- [ ] `context/decisions.md` has a one-line entry for each ADR.
- [ ] Code changes reference the ADR number.
- [ ] Rejected ADRs are kept (they show what was considered).

## Done-when

- The decision is documented, discussed, and recorded.
- Future contributors can read the ADR and understand _why_, not just _what_.
