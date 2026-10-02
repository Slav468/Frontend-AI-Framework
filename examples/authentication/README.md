# Authentication Example — full walkthrough

A complete, framework-realistic implementation of auth session management
(login → session probe → logout), demonstrating how this framework expects
authentication to be built end to end — **cookie sessions, single-flight
refresh, 401≠403, and a designed state machine** — not bearer tokens in
`localStorage`.

Stack assumed: React 19 + TypeScript + TanStack Query + zod, with httpOnly
session cookies set by whatever backend/BFF the project uses (the service
layer only calls `fetch` — it is not coupled to Next.js or any other
meta-framework). Adapt to the project's actual stack from `context/stack.md`.

## Files (read in order)

| File                                                             | Layer    | What it demonstrates                                                                  |
| ---------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------- |
| [`schema.ts`](./schema.ts)                                       | contract | zod as single source of types + the auth error taxonomy                               |
| [`api/auth-service.ts`](./api/auth-service.ts)                   | service  | cookie sessions, `single-flight refresh` gate, `401 ≠ 403`, cancellation pass-through |
| [`hooks/use-auth.ts`](./hooks/use-auth.ts)                       | data     | session query, login/logout mutations, query invalidation graph                       |
| [`components/login-form.tsx`](./components/login-form.tsx)       | UI       | form lifecycle: native → schema → mutation, in-flight (not disabled) submit           |
| [`components/session-guard.tsx`](./components/session-guard.tsx) | UI       | route guard branching on the auth state machine                                       |
| [`tests/auth.test.tsx`](./tests/auth.test.tsx)                   | tests    | behavior tests over success/validation/redirect states                                |

## The problems this example solves (trace them)

- **Token storage**: login sets an httpOnly cookie server-side; nothing is
  held in JS. No `localStorage` bearer — `skills/api/authentication`.
- **Single-flight refresh**: `currentRefresh` gate ensures one refresh for
  N parallel 401s, preventing logout storms; `withAuthRetry` retries once.
- **401 vs 403**: unauthorized → redirect to login; forbidden → "you can't
  access this", not another login screen.
- **State machine, not flags**: components branch on `session / null /
  loading / error`, never on `isAuthenticated && !isRefreshing`.

- **Cookies ride with fetch automatically** — no manual header/auth wiring
  needed for the session probe.

## The rules this feature obeys (trace them)

- Contract typed from one schema source — `skills/typescript/api-contracts`,
  `skills/api/create-api-service`.
- Error taxonomy normalized in the service; components switch on `kind` —
  `skills/api/error-normalization`.
- Refresh races collapsed by a single-flight gate —
  `skills/api/authentication`.
- Four data states (loading/empty/error/success) designed in the UI —
  `skills/react/create-component`, `skills/ui/empty-states`.
- Form: native validation first, schema for cross-field, double-submit
  guarded without disabling — `skills/html/forms-and-validation`,
  `skills/ui/form-ux`.
- Tests assert behavior, not internals — `personas/test-engineer`.

## Extending it

- Add password reset: new `/api/auth/forgot` + `/reset` with tokenized
  routes; the service reuses the same `request()` core → one error taxonomy.
- Add role-gated UI: `skills/api/authorization` — `SessionGuard` + a
  role check returning the forbidden state (not another redirect).
