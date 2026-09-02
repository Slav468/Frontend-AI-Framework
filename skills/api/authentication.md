---
name: Authentication
description: Integrate an auth flow (login, session, token refresh, logout) with secure token storage, refresh races handled and every UI state covered.
tier: core
tags:
  - api
  - security
---

# Authentication

Wire the app to an identity provider so that sessions survive refresh, tokens
refresh without user-visible failures, and secrets never touch the client
bundle.

## When To Use

- Login/registration flows are built or rewired (OAuth redirect, magic link,
  credentials, session cookie, JWT).
- 401 handling, token refresh, or logout behavior is broken or missing.

## Method

1. **Pick the session model from the backend, not the frontend**: httpOnly
   cookie sessions (prefer) or bearer tokens in memory. Tokens in
   `localStorage` are an XSS liability — only if the platform demands it, and
   then say so in `context/decisions.md`.
2. **Route the flow through the framework's primitives** where available
   (middleware/session helpers); a hand-rolled auth layer in client code
   re-validates nothing.
3. **Handle refresh races**: multiple parallel 401s must trigger exactly one
   refresh (single-flight promise); queued requests replay after refresh or
   fail cleanly. The classic bug: refresh fires N times and logs the user out.
4. **Map every state**: unauthenticated, authenticating, authenticated,
   refresh-in-progress, expired, forbidden (403 ≠ 401 — forbidden means
   "logged in but not allowed", not "log in again").
5. **Logout is server-aware**: invalidate the session server-side, clear
   client cache (query caches, stores), and redirect. Clearing only client
   state leaves a live session behind.

## Checkpoints

- Tokens/cookies stored per the secure model; no secrets in client code
  (`rules/frontend/security.md`).
- 401 → single-flight refresh + replay; 403 handled distinctly.
- Login/refresh/logout/expired states each have a designed UI behavior.

## Done-when

- Auth flow verified end-to-end in the running app (login, reload persistence,
  expired-token recovery, logout), and no token material appears in logs.
