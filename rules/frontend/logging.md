# Logging Rules

What, when, and how to log on the frontend — logs are a debugging surface, not a diary.

## What to Log

- User-impacting errors, failed network requests, and unexpected states.
- Boundary events that reconstruct a session when debugging: failed mutations, unhandled rejections, fallback-UI activations.
- Avoid logging sensitive data: passwords, tokens, full payment info, PII beyond what's necessary.

## Levels

- Use `debug`/`info`/`warn`/`error` levels consistently; production builds should default to `warn`+ only.
- Strip or gate `console.log` debug statements before merging — use a logger utility instead of raw `console.log`.
- `error` means "needs attention/action"; if nobody will act on it, it's a `warn`. Inflating levels trains people to ignore alerts.

## Structure

- Prefer structured log objects (`{event, userId, context}`) over free-text strings when a logging service is in use.
- Include correlation context (request id, action name, route) so a failed mutation can be traced to its network call and back.
- Errors carry the operation and enough state to reproduce — never payloads with credentials or PII.
