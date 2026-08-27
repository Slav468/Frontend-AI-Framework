# Error Handling Rules

Consistent, user-respecting error handling across the frontend.

## Boundaries

- Wrap route-level or feature-level trees in an Error Boundary to prevent a single component crash from blanking the whole app.
- Show a helpful fallback UI, not a raw stack trace, to end users.

## Async Errors

- Every `await`ed call that can fail is wrapped in try/catch or has a `.catch`.
- Surface actionable messages ('Could not save — check your connection') rather than raw error objects.

## Logging

- Log unexpected errors to an error-tracking service in production; don't just `console.error` and move on.
- Never expose stack traces or internal error details to end users.
