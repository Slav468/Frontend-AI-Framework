---
name: Security Review
description: Audit a changeset for web security defects — XSS vectors, exposed secrets, broken authz, unsafe data flows — with severity-rated, evidence-backed findings.
tags:
  - quality
  - security
---

# Security Review

Hunt for exploitable defects, not theoretical purity. Every finding states
the attack scenario it enables.

## When To Use

- Reviewing changes that touch auth, forms, API calls, rendering of user
  content, redirects, file uploads, or config/env handling.

## Checklist (frontend-specific)

- **XSS**: `dangerouslySetInnerHTML`/`v-html` with non-static content; URLs
  from user data (`javascript:`/`data:` hrefs); `target="_blank"` without
  `rel="noopener"`; markdown/rich-text rendered without sanitization.
- **Secrets & config**: API keys/tokens in client bundles (`NEXT_PUBLIC_`
  abuse), secrets in repo/config/logs, privileged operations reachable from
  client code that should be server-side.
- **Trust boundaries**: client validation treated as authorization (server
  must re-validate every input); IDOR — object access by raw ID without
  ownership check; auth checks only in UI (hidden button ≠ hidden route).
- **Injection into queries/storage**: string-built queries/paths; SSRF via
  user-controlled fetch URLs; open redirects (`?next=` unchecked).
- **Transport & storage**: sensitive data in localStorage where httpOnly
  cookies belong; tokens in URLs; missing `SameSite`/`Secure` cookie flags.
- **Supply chain**: new dependencies without justification (see dependency
  policy); `postinstall` scripts in newly added packages.

## Method

1. Map data flow: where does untrusted input enter, where does it reach
   DOM/URL/query/server? One untrusted source → sink is a finding.
2. Assume every client-side check is bypassable; verify the server-side
   counterpart exists (in the diff or confirmed from repo code).
3. Rate severity by impact × reachability; a hardening suggestion is not a
   vulnerability — label it as such.

## Report format

- `file:line` — severity (critical/high/medium/low) — attack scenario —
  concrete fix (e.g. "sanitize via DOMPurify at sink X").

## Checkpoints

- Every untrusted source traced to its sinks; no unmitigated XSS/authz holes.
- No secrets in client code or repo; server re-validates client input.
- Findings separate vulnerabilities from hardening suggestions.

## Done-when

- All findings severity-rated with attack scenario + fix; no critical/high
  finding left without a concrete remediation path.
