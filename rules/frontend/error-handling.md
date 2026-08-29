# Error Handling Rules

Consistent, user-respecting error handling across the frontend.

## Boundaries

- Wrap route-level or feature-level trees in an Error Boundary to prevent a single component crash from blanking the whole app.
- Show a helpful fallback UI, not a raw stack trace, to end users.
- Boundaries live at feature seams (one per route/feature, smaller around risky widgets) — one global boundary turns a broken widget into a broken app.

## Async Errors

- Every `await`ed call that can fail is wrapped in try/catch or has a `.catch`.
- Surface actionable messages ('Could not save — check your connection') rather than raw error objects.
- Distinguish retryable failures (network/5xx — offer retry) from non-retryable ones (4xx validation — show what to fix); auto-retry only idempotent reads.
- Preserve user input on failure — an error must never cost the user their work.
- Swallowing an error (`catch {}`) is forbidden without a comment stating why and where it is surfaced instead.

## Logging

- Log unexpected errors to an error-tracking service in production; don't just `console.error` and move on.
- Never expose stack traces or internal error details to end users.
