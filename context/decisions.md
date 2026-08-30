# Decisions (ADR log)

Record significant architecture and product decisions so the agent doesn't re-litigate
them or contradict them. This file is filled in by the user (`provided by user`) or
extracted during analysis (`confirmed from: <path>`), never invented.

## Fill-in template (ADR entry)

```markdown
## <title> — <YYYY-MM-DD>

- **Status:** proposed | accepted | superseded
- **Context:** why the decision exists (constraint / problem / trade-off).
- **Decision:** what was chosen, in one or two sentences.
- **Consequences:** what this enables and what it costs/forbids.
- **Source:** confirmed from: `<path>` | provided by user | needs human
```

## Example entries (project bootstrap)

```markdown
## CSS Naming Methodology — 2026-08-30

- **Status:** accepted
- **Context:** Need a consistent, grep-able naming convention for a large SCSS
  codebase with multiple developers. BEM provides clear structure and avoids
  specificity wars.
- **Decision:** Use BEM (`block__element--modifier`) for all CSS class names.
  No bare modifiers, no elements outside their block context.
- **Consequences:** Predictable class names, easy to search, no specificity
  escalation. Cost: longer class names, strict hierarchy rules.
- **Source:** provided by user

## Folder Structure — 2026-08-30

- **Status:** accepted
- **Context:** Project has distinct domains (auth, dashboard, admin) that evolve
  independently. Feature-based structure keeps related code colocated.
- **Decision:** Use feature-based folder structure: `features/<domain>/`
  containing components, hooks, services, types per domain.
- **Consequences:** High cohesion within features, clear boundaries. Cost:
  potential duplication of shared utilities (mitigated by `shared/` layer).
- **Source:** provided by user

## State Management — 2026-08-30

- **Status:** accepted
- **Context:** Need to manage both server state (API data) and client state
  (UI preferences, modals). Mixing them causes unnecessary re-renders.
- **Decision:** Use TanStack Query for server state, Zustand for client state.
  No Redux — the project doesn't need time-travel debugging.
- **Consequences:** Clear separation, automatic caching/refetching for server
  state, simple global store for client state. Cost: two libraries to learn.
- **Source:** provided by user
```

## Referenced by

- `/clarify-task`, `/sync-context` — read before proposing architecture changes.
- `policies/architecture/change-policy.md` — a change that contradicts a logged
  decision requires either an explicit override or a new `superseded` entry.

## Rules

- Log decisions that affect architecture, API contracts, data ownership or
  performance/security boundaries — not implementation trivia.
- When superseding: mark the old entry `superseded` and link to the new one.
- Never rewrite history; append new entries.
