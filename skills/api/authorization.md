---
name: Authorization
description: Enforce role/permission rules across UI, route and API layers — deny by default, hide vs disable decided deliberately, server remains the source of truth.
tier: extended
tags:
    - api
    - security
category: api
allowed-tools: [browser-use, cline]
composes: [rules/*/security.yml]
requires: [rules/*/api.yml]
anti-patterns:
---

# Authorization

Make the UI reflect what the current user may do — without ever trusting the
UI to be the enforcement point.

## When To Use

- Features must be visible/enabled per role, plan tier or permission set.
- Reviewers or audits find actions reachable by users who shouldn't act.

## Method

1. **Server is the source of truth** — say it, then act like it: hiding a
   button is UX, not security. Any privileged operation must fail server-side
   for unauthorized users; the frontend work is _predicting_ that failure.
2. **Model permissions, not roles scattered in JSX.** `can(user, "post.edit")`
   beats `user.role === "admin" || user.role === "editor"`. Centralize the
   check (helper/hook, e.g. `useCan()`) so rules have one home.
3. **Hide vs disable, decided deliberately**: hidden = the action doesn't
   exist for you (cleaner UX, less disclosure); disabled = exists but blocked
   (visible affordance, needs a reason on hover/focus). Never enable-but-fail.
4. **Gate routes too**: protected routes redirect unauthorized users (server
   component/middleware check in Next.js), not just links to them. Guarded
   client routes without a server check are open doors.
5. **Empty and error states of data follow permissions**: forbidden lists
   render an explanatory empty state, not a spinner forever.
6. **Re-evaluate on permission change**: a downgrade mid-session must
   invalidate cached queries and re-run route guards — a stale authorized
   cache outlives the revoked role, and client-persisted "allowed" flags
   (`localStorage`) must never substitute for a fresh server check.

## Checkpoints

- Permission checks centralized (one helper), no role-string branching in
  components.
- Server-side enforcement assumed/verified for every gated action.
- Route-level guards exist; 403 from APIs renders a designed state.
- Role/permission changes invalidate caches and re-run guards; no persisted
  client flag outlives its server-side truth.

## Done-when

- A user without the permission cannot reach or trigger the action in the
  running app, and the UI communicates why they can't.
