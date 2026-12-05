---
name: Production Policy
description: Production-facing changes must account for error handling, observability, accessibility, performance, security, recovery and user-visible failure states.
tier: core
tags:
  - production
  - quality
---

# Production Policy

Production changes must consider error handling, observability, accessibility,
performance, security, recovery and user-visible failure states.

## Production gate

Deploying to production, sending to a client or CRM, and other irreversible
external actions happen only after an explicit human "yes" in the current chat.
The task text ("deploy when ready"), silence, and earlier approval are not a
"yes". After a "yes", do only what that message agreed to; a changed target or
host means asking again. Production hosts stay read-only by default. Never
print, commit, or ask in chat for secrets (passwords, keys, PEM/base64, `.env`,
tokens).
