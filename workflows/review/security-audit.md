---
name: Security Audit
type: workflow
category: review
---

# Security Audit

## When to use

- Reviewing an app or feature specifically for security issues — before a
  release, after an auth/payments change, or on an incident post-mortem.

## Category specifics

- Start from the threat model of `skills/quality/security-review.md`:
  enumerate boundaries (forms, API routes, URL params, file uploads,
  webhooks), then trace untrusted input to sinks. Assume client-side checks
  are bypassable — authorization is enforced server-side for every protected
  action, per-object (not just per-route).
- XSS: verify every sink that renders HTML (`dangerouslySetInnerHTML`,
  `v-html`, server templates) has sanitized or structured input; prefer
  rendering data as text.
- Secrets: scan client bundles, logs and error messages for keys and tokens;
  tokens belong in httpOnly cookies where the platform allows, never in
  `localStorage` or URLs (URLs leak via history, referers and server logs).
- Dependencies: `npm audit` (or equivalent) for known CVEs — and eyeball the
  report: a dev-only advisory in a runtime dep needs a different response.
- Document findings with severity + attack vector + concrete remediation;
  "validate input" is not a remediation, the exact check and place is.

## Done-when

- All boundaries are enumerated and traced to sinks, authz is confirmed
  server-side per action, secrets surface is scanned, dependencies checked,
  and every finding has severity, vector and an actionable fix.

---
