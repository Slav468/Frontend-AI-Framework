# Dashboard Example — full walkthrough

A complete, framework-realistic implementation of an analytics dashboard over
an orders feed: contract → service → data → UI → tests. Demonstrates the
derived-state and finite-filter patterns.

Stack assumed: React 18/19 + TypeScript + TanStack Query + zod. Adapt to the
project's actual stack from `context/stack.md`.

## Files (read in order)

| File                                                               | Layer    | What it demonstrates                                                                         |
| ------------------------------------------------------------------ | -------- | -------------------------------------------------------------------------------------------- |
| [`schema.ts`](./schema.ts)                                         | contract | zod schemas + inferred types; one `status` enum source                                       |
| [`api/orders-service.ts`](./api/orders-service.ts)                 | service  | typed service, error taxonomy, timeout+cancellation wiring                                   |
| [`hooks/use-orders.ts`](./hooks/use-orders.ts)                     | data     | derived query key from a domain constant, staleTime decision                                 |
| [`components/dashboard.tsx`](./components/dashboard.tsx)           | UI       | derived stats (never duplicated state), finite filter state, skeleton + error + empty states |
| [`components/dashboard.test.tsx`](./components/dashboard.test.tsx) | tests    | behavior-focused (states, filter, no extra fetch)                                            |

## The rules this feature obeys (trace them)

- Contract typed from one schema source — `skills/api/create-api-service`.
- Components never call `fetch` — the service owns transport — `rules/frontend/api.md`.
- Query key derived in one factory; `staleTime` is a decision, not an accident —
  `skills/react/data-fetching`.
- Stats are derived in render (`useMemo`), not stored in state — `rules/frontend/react.md`.
- Loading skeleton (no spinners), empty with next action, retryable error —
  `skills/react/create-component`.
- Filter is a finite state, rendered with `aria-pressed` — `skills/ui/interface-guidelines.md`.

## Extending it

- Add a "shipped this week" metric: derive from `placedAt` with `Intl`.
- Add server-side pagination: extend the service with `cursor` and the schema
  with `nextCursor`, mirroring `examples/crud`.
- Suggested project placement: `features/dashboard/`.
