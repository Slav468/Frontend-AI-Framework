# Logging Rules

What, when, and how to log on the frontend.

## What to Log

- User-impacting errors, failed network requests, and unexpected states.
- Avoid logging sensitive data: passwords, tokens, full payment info, PII beyond what's necessary.

## Levels

- Use `debug`/`info`/`warn`/`error` levels consistently; production builds should default to `warn`+ only.
- Strip or gate `console.log` debug statements before merging — use a logger utility instead of raw `console.log`.

## Structure

- Prefer structured log objects (`{event, userId, context}`) over free-text strings when a logging service is in use.
