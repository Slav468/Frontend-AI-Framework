---
name: Client Data Protection
description: Protecting data in the browser — CSRF defense in depth, secure client storage choices, XSS persistence and PII handling on the client.
tier: core
tags:
  - security
---

# Client Data Protection

The browser is hostile territory: any data on the client is readable by XSS,
extensions and the user. The skill is minimizing what lives there and
hardening the request paths that remain.

## When To Use

- Handling auth state, personal data (PII) or payments in a client app;
  designing CSRF defense; deciding what may be cached/stored in the browser.

## CSRF defense in depth

- **SameSite cookies first**: `Set-Cookie: …; SameSite=Lax; Secure;
  HttpOnly` — Lax blocks cross-site POST carries; `Strict` for
  high-sensitivity cookies (at the cost of top-nav login UX).
- **CSRF tokens** for state-changing requests: server-issued random token,
  double-submit cookie or synchronizer pattern — the token binds the form to
  the session, not to a guessable value.
- **CORS is not CSRF protection**: CORS blocks reading responses, not
  sending requests. A `Content-Type: application/json` requirement +
  custom header adds a cheap same-site barrier for API-only apps.
- Re-authentication (step-up) for destructive actions; CSRF checks never
  gate on `Referer` alone.

## Secure client storage

- Tokens that the server can make HttpOnly cookies *stay* HttpOnly cookies —
  localStorage tokens are readable by any XSS and every malicious extension.
  JWT-in-localStorage is accepted only with short expiry + rotation and a
  written rationale (`skills/security/secure-session`).
- Data classification before storage: secrets and full PII — never in
  browser storage; per-user cached data — versioned and wiped on logout
  (`skills/javascript/client-storage`, SW caches in
  `skills/javascript/pwa`).
- Anything read from storage is untrusted input from the past — validate on
  read (schema, version) before it reaches state or innerHTML.

## XSS-to-data pipeline

- XSS turns "client-side data" into "attacker-side data": sanitize on input
  *and* output, avoid `innerHTML` with interpolated data, prefer
  `textContent`/framework escaping (`skills/html/security`,
  `skills/security/dom-and-js-hardening`).
- POST-auth redirect targets validated (open-redirect is a phishing vector);
  PII never lands in URLs/logs/telemetry (query strings out, payload bodies
  redacted).

## Rules

- Every state-changing request documents its CSRF layer (SameSite + token or
  the documented API-only rationale).
- Logout/storage wipe is complete: cookies, localStorage, sessionStorage,
  IDB stores, SW caches (`skills/javascript/pwa` rules).
- Payments/PII flows never log full payloads client-side; telemetry fields
  pass a PII checklist.

## Checkpoints

- Cookies: `HttpOnly`+`Secure`+`SameSite` set; tokens in storage justified
  in writing.
- CSRF token present on every mutation path; CORS config reviewed against
  the actual origin list.
- Storage inventory (what, where, wipe-on-logout) exists and is tested.

## Done-when

- Mutations are CSRF-hardened in depth, sensitive data either never touches
  browser storage or is justified/wiped, XSS output discipline holds, and the
  storage inventory is verifiable in tests.

Source material: [Frontend-knowledge-vault-ru](https://github.com/nik1138/Frontend-knowledge-vault-ru) (MIT), adapted.
