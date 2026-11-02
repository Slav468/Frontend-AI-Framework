---
name: Security Review
description: Audit a changeset for web security defects — XSS vectors, exposed secrets, broken authz, unsafe data flows — with severity-rated, evidence-backed findings.
tier: core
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

1. **Threat-model the diff first** (5 minutes): map trust boundaries — HTTP
   requests, form fields, file uploads, webhooks, third-party API responses,
   and LLM/model output; name the assets worth stealing; run a quick STRIDE
   lens per boundary (Spoofing, Tampering, Repudiation, Information
   disclosure, DoS, Elevation of privilege). A control without a threat
   model is a guess — most breaches begin in design, not code.
2. Map data flow: where does untrusted input enter, where does it reach
   DOM/URL/query/server? One untrusted source → sink is a finding.
3. Assume every client-side check is bypassable; verify the server-side
   counterpart exists (in the diff or confirmed from repo code).
4. Rate severity by impact × reachability; a hardening suggestion is not a
   vulnerability — label it as such.

## Boundary rules (always / ask first / never)

- **Always do**: validate all external input at the boundary; encode output
  (never bypass framework auto-escaping); sessions in httpOnly + Secure +
  SameSite cookies; security headers present (CSP, HSTS,
  X-Content-Type-Options); server-side URL fetches allowlisted (SSRF).
- **Ask first** (human approval): auth-flow changes, new PII categories,
  CORS changes, upload handlers, rate-limit changes, elevated roles.
- **Never do**: commit secrets (code or history), client-side-only authz,
  trust an audit as proof of safety — audits match known advisories only;
  a brand-new package with `postinstall` needs review regardless of its
  audit result.
- **LLM/model output is untrusted input**: never pass it to `innerHTML`,
  `eval`, queries or shells; keep secrets and other users' data out of
  prompts.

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
