# Security Standard

Verifiable frontend security requirements. The browser is an untrusted client —
design for it.

## Requirements

1. **Trust boundary at the server.** Never rely on client-side checks for
   authorization, ownership or rate-limit decisions. The server validates every
   request regardless of UI state.
2. **XSS prevention.** Escape/encode by default (React does); never use
   `dangerouslySetInnerHTML` with unsanitized input. Sanitize rich content
   server-side or with an allowlist library. Validate against `text/javascript`,
   `data:` and `javascript:` URL schemes in `href`/`src` built from user data.
3. **Secrets.** No secrets (tokens, API keys, passwords) in client code,
   client env, or log output. Env vars referenced in `NEXT_PUBLIC_*` are public
   by construction — treat them as public. Keep server-side values in server-only
   modules/env.
4. **Auth and sessions.** Store tokens per project convention (httpOnly cookie
   preferred); refresh/expire properly; log out invalidates everywhere. Do not
   mirror auth decisions in both client and server with contradictory logic.
5. **CSRF.** For cookie-based auth, protect state-changing endpoints (csrf token,
   same-site cookies, origin checks).
6. **Third-party supply chain.** Pin dependencies, review `package.json` changes
   in PRs, run `npm audit`/CI vulnerability scan; avoid inline scripts and unsafe
   CDN deps.
7. **Input validation.** Validate and constrain all input at the boundary
   (forms, URL params, headers) — types, ranges, lengths, allowed values.

## Verification

- `npm audit` (or `pnpm audit`) clean or with accepted risks documented.
- Secrets scan in CI (e.g. gitleaks) for committed tokens.
- Security-review pass on every auth/payment/data-sensitive feature
  (`skills/quality/security-review`, `workflows/review/security-audit`).

See `policies/security/*`, `rules/frontend/security.md`,
snippets `api/normalize-error.ts`.
