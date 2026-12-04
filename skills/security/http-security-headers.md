---
name: HTTP Security Headers
description: HTTP security headers done right — CSP policy building, HSTS, content-type and frame protections, SRI for third-party assets.
tier: core
tags:
  - security
---

# HTTP Security Headers

Headers are the server-side safety net that contains what client hardening
misses. They are set once, verified once, and silently missing when nobody
checks — so the check is part of the definition of done.

## When To Use

- Setting/reviewing the security posture of any web app: CSP, HSTS,
  content-type/frame protections, and integrity of third-party assets.

## The header set

- **Content-Security-Policy** — the big one. Start from
  `default-src 'self'`; add `script-src 'self'` (nonce- or hash-based for
  inline: `'nonce-…'`, never `unsafe-inline`); style is the pragmatic
  exception where frameworks force `style-src 'unsafe-inline'` (document it);
  `img-src`/`connect-src`/`font-src` enumerated; `object-src 'none'`;
  `base-uri 'self'`; `frame-ancestors 'self'` (replaces X-Frame-Options).
  Roll out as **report-only first** (`Content-Security-Policy-Report-Only` +
  `report-to`), triage violations, then enforce. WASM needs
  `'wasm-unsafe-eval'` in `script-src` (`skills/javascript/webassembly`).
- **Strict-Transport-Security** — `max-age=63072000; includeSubDomains`,
  `preload` only after the whole-domain HTTPS audit; HSTS kills downgrade and
  cookie-hijack angles.
- **X-Content-Type-Options: nosniff** — always; prevents MIME-confusion
  execution of user uploads.
- **X-Frame-Options: DENY** — legacy complement to `frame-ancestors`;
  clickjacking defense for older browsers.
- **Referrer-Policy: strict-origin-when-cross-origin** — default-strict;
  full URL leakage to third parties is a privacy bug.
- **Permissions-Policy** — deny-by-default for unused powerful features
  (camera, geolocation, …).
- **Subresource Integrity** — `integrity="sha384-…"` (+ `crossorigin`) on
  every `<script>`/`<link>` from a CDN; hashes regenerated on version bump,
  and a fallback plan for the blocked-asset case (SRI failure = asset not
  executed — that is the point).

## Rules

- Headers belong at the server/edge config (nginx/CDN/hosting layer), not
  per-page `<meta>` (meta can't express `frame-ancestors`, `report-to`, and
  arrives too late) — exceptions documented.
- `unsafe-inline`/`unsafe-eval` in an enforced policy is a review blocker
  unless documented with the framework constraint that forces it.
- Third-party scripts get an inventory: who, why, which CSP source — an
  unaudited analytics tag is a script-injection liability
  (`skills/security/dom-and-js-hardening`).
- Verify with a header checker on every deploy target (prod + previews) —
  each host config can silently drop headers (`DEPLOY_TARGETS` discipline).

## Checkpoints

- CSP: report-only phase completed, violations triaged, enforced policy
  nonce/hash-based, report endpoint receiving.
- HSTS/nosniff/frame-ancestors/referrer-policy present on all deploy targets.
- Every third-party asset carries SRI and a documented owner/purpose.

## Done-when

- Enforced CSP ships without `unsafe-inline` scripts (or documented
  exceptions), the full header set is verified on every host that serves the
  app, and third-party assets are integrity-checked and inventoried.

Source material: [Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru) (MIT), adapted.
