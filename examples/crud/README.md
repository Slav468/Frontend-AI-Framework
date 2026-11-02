# CRUD Example — full walkthrough

A complete, framework-realistic implementation of list + create for one
entity (Post), demonstrating how this framework expects a feature to be
built end to end — contract → service → data → UI → tests.

Stack assumed: React 19 + TypeScript + TanStack Query + zod. Adapt to the
project's actual stack from `context/stack.md`.

## Files (read in order)

| File                                                     | Layer    | What it demonstrates                                                                   |
| -------------------------------------------------------- | -------- | -------------------------------------------------------------------------------------- |
| [`schema.ts`](./schema.ts)                               | contract | zod as the single source of types (`z.infer`), runtime validation at the boundary      |
| [`api/posts-service.ts`](./api/posts-service.ts)         | service  | typed service, error taxonomy, cancellation pass-through                               |
| [`hooks/use-posts.ts`](./hooks/use-posts.ts)             | data     | derived query keys, invalidation graph, optimistic update with rollback                |
| [`components/post-list.tsx`](./components/post-list.tsx) | UI       | all four data states, stable keys, semantic markup                                     |
| [`components/post-form.tsx`](./components/post-form.tsx) | UI       | form lifecycle: native validation → schema → mutation, in-flight (not disabled) submit |
| [`tests/post-list.test.tsx`](./tests/post-list.test.tsx) | tests    | behavior-focused tests over the data states                                            |

## The rules this feature obeys (trace them)

- Contract typed from one schema source — `skills/api/create-api-service`.
- Error taxonomy normalized in the service — components switch on variants,
  never on `status`.
- Query keys derived in one factory; mutations invalidate exactly what they
  changed — `skills/react/data-fetching`, `rules/frontend/nextjs-data-caching.md`.
- Four data states designed in the UI — `skills/react/create-component`.
- Form: native validation first, schema for cross-field, double-submit
  guarded without disabling — `skills/html/forms-and-validation`.
- Tests assert behavior, not internals — `personas/test-engineer`.
- Labels, roles and announcements accessible — `rules/ui/html.md`.

## Extending it

- Add edit: reuse the form with `updatePostInput.partial()` and
  `useUpdatePost` (already shows the optimistic/rollback pattern).
- Delete: confirm before destructive action (`rules/ui/uiux.md`), then
  `useDeletePost` — note it removes the detail cache, not just refetches.
- Suggested project placement: `features/posts/` mirroring these files.
