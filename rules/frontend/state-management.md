# State Management Rules

Choosing and using the right state tool for the job.

## Decision Order

- 1. Local component state (`useState`/`useReducer`) — default choice.
- 2. Lifted state / composition — when 2-3 nearby components need to share it.
- 3. Context — for state read by many components across the tree, that changes infrequently.
- 4. Global store (Redux/Zustand/Jotai) — only when the app has genuinely complex, cross-cutting client state.

## Server State

- Treat data fetched from an API as 'server state' — manage it with a data-fetching library, not the same store as UI state.

## Anti-patterns

- Don't put everything in global state 'just in case'.
- Don't duplicate server data into local state and let it drift out of sync — derive or refetch instead.
