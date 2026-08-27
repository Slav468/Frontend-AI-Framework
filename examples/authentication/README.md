# Example: Authentication

Reference pattern for login, signup, and session handling.

## Suggested Structure

- `features/auth/components/` — LoginForm, SignupForm.
- `features/auth/api/` — auth endpoints (login, refresh, logout).
- `features/auth/hooks/` — `useSession`/`useAuth` hook exposing current user + auth actions.
- `middleware.ts` — route protection for authenticated-only routes (Next.js).

## Key Patterns to Follow

- Follow `skills/api/authentication.md` for token storage and session-expiry handling.
- Forms follow `skills/react/create-form.md` — validated, accessible, clear error states.
- Server-side session verification, never trust a client-only auth check.

## Related

- See `workflows/feature-development.md` and the relevant `skills/` files for step-by-step guidance when building this.
