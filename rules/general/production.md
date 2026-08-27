# Production Readiness Rules

What 'done' means before code ships.

## Reliability

- Every network call has error handling and a loading/pending state.
- Never leave `console.log`/debug statements in shipped code — use a real logger with levels.
- Feature-flag risky changes when possible instead of shipping directly to 100% of users.

## Security

- Never trust client-side validation alone — validate on the server too.
- Sanitize any user-generated content rendered as HTML.
- Keep secrets in environment variables, never hard-coded.

## Observability

- Log enough context to debug an incident (request id, user id if applicable) without logging PII/secrets.
- Add error tracking (e.g. Sentry) hooks for uncaught exceptions in new critical paths.

## Rollback

- Prefer changes that are easy to revert (small, isolated commits/PRs).
- Database migrations should be backward-compatible with the previous app version when possible.
