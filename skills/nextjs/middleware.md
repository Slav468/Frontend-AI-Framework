---
name: Middleware
description: Write Next.js middleware that runs at the edge for every matched request — auth redirects, header injection, A/B routing — scoped narrowly and failing open where safe.
tags:
  - nextjs
tier: extended
---

# Middleware

Middleware runs before every request it matches. That's its power and its
blast radius: a bug here breaks the whole app, silently.

## When To Use

- Auth-gating routes, rewriting/redirecting paths, adding security headers,
  feature-flag or A/B routing at the edge.

## Method

1. **Scope the matcher ruthlessly**: default `matcher` patterns run on
   static assets and images too — exclude `_next/static`, images, public
   files. Middleware on every request is a tax on the whole site.
2. **It runs on the edge — keep it cheap**: no DB calls, no heavy Node APIs.
   Auth checks via session cookie verification or a fast JWKS check; heavy
   authorization belongs in the page/handler.
3. **Fail in the designed direction**: expired session → redirect to login
   with `?from=` for return; but a _middleware error itself_ should fail open
   (let the page's own guards handle it) unless the route is truly private —
   decide and document per route group.
4. **Redirects don't loop**: middleware redirect + page redirect to each
   other is a classic infinite loop; test the logged-in/logged-out matrix
   for every gated route.
5. **Headers: set, don't append**: request-id, CSP, user headers via the
   documented request/response mutation patterns; verify in curl that
   headers appear exactly once.
6. **Middleware never owns state**: sessions/DB lookups stay server-side;
   anything it verifies is only a fast pre-filter — the page/handler
   re-checks authoritatively, because middleware math can drift from the
   real guard it was meant to pre-empt.

## Checkpoints

- Matcher excludes static/assets; no heavy work per request.
- Redirect matrix (in/out, each protected route) tested — no loops.
- Middleware failures can't take down unrelated routes.
- Handlers re-verify what middleware only pre-filtered.

## Done-when

- Gated routes behave correctly in all auth states (verified by curl +
  browser), and middleware runs only on intended paths (network tab / logs).
