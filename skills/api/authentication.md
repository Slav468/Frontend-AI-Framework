---
name: Authentication
description: Integrate an auth flow (login, session, token refresh, logout) with secure token storage, refresh races handled and every UI state covered.
tier: extended
tags:
    - api
    - security
category: api
allowed-tools: [browser-use, cline]
composes: [rules/*/security.yml]
requires: [rules/*/api.yml]
anti-patterns:
    - Do NOT store OAuth tokens in localStorage — XSS vulnerability; use httpOnly cookies or in-memory state only
    - Do NOT handle 401 without single-flight refresh — multiple concurrent refreshes cause logout loops
    - Do NOT clear auth state on logout without server-side invalidation — client-only clearing leaves live sessions
    - Do NOT ignore multi-tab session consistency — a logout in one tab must propagate to all tabs
    - Do NOT use bearer tokens in URL parameters — they appear in server logs and browser history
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
6. **Multi-tab sessions stay consistent**: a logout or expiry in one tab
   must reach the others (storage/logout event, BroadcastChannel) — two
   tabs with different auth states is the bug users describe as "it logged
   me back in".

## Checkpoints

- Tokens/cookies stored per the secure model; no secrets in client code
  (`rules/frontend/security.md`).
- 401 → single-flight refresh + replay; 403 handled distinctly.
- Login/refresh/logout/expired states each have a designed UI behavior.
- Auth state changes propagate across open tabs.

## Done-when

- Auth flow verified end-to-end in the running app (login, reload persistence,
  expired-token recovery, logout), and no token material appears in logs.
