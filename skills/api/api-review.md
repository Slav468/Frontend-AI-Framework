---
name: Api Review
description: Review API integration code — typed contracts, error taxonomy, auth/secret boundaries, cancellation and retries — as an audit with severity-rated findings.
tier: extended
tags:
    - api
category: api
allowed-tools: [browser-use, cline]
composes: [rules/*/api.yml]
requires: [rules/*/security.yml]
anti-patterns:
    - Do NOT treat runtime validation as a substitute for typed contracts — hand-rolled interfaces next to validators drift is a finding
    - Do NOT ignore error taxonomy — transport failures, validation errors, and business errors must be distinguishable in code
    - Do NOT allow secrets in client code or URLs — server must re-validate everything the client validated
    - Do NOT swallow auth errors — 401/403 must be handled distinctly (logout/redirect), not swallowed
    - Do NOT omit cancellation and retry policy — default fetch does not retry, and non-idempotent POSTs must not be retried without deliberate policy
---

# Api Review

Audit API integration code for typed contracts, error taxonomy, auth/secret boundaries, and
cancellation/retry policy — producing severity-rated findings that gate shipping.

## When To Use

- Auditing or reviewing client-side API integration code before merge.
- Verifying typed contracts (TypeScript interfaces, Zod, etc.) match the actual transport responses.
- Checking that error taxonomy distinguishes transport, validation, and business errors.
- Verifying auth flows and that no secrets leak into client code or URLs.
- Confirming cancellation and retry policies are explicit, not accidentally omitted.

## When NOT To Use

- Writing new API integration code from scratch — use `skills/api/create-api-service.md`.
- Defining API design or server-side contract structure — use `skills/api/create-api-service.md`
  and `skills/api/api-migration.md`.
- General security posture beyond API boundaries — use `skills/quality/security-review.md`.
- Overall code quality — use `skills/quality/code-review.md`.

## Method

Follow `skills/CONTRACT.md`. Apply the checkpoints below inside each step as an audit pass over
the integration code:

1. **Inspect** the existing API client code — transport layer, type definitions, error handling,
   auth wiring.
2. **Trace** each endpoint to its type contract and error shape — confirm the runtime validator
   and the declared type agree.
3. **Verify** that secrets are not present in client code or URLs, and that the server re-validates
   everything the client validated.
4. **Confirm** cancellation (AbortController) and retry policy are explicit and correct per
   idempotency.
5. **Report** findings severity-rated (critical / high / medium / low) with remediation.

## Checkpoints

- [ ] Typed contracts exist for every endpoint and are derived from or consistent with the runtime validator.
- [ ] Error taxonomy is distinguishable: transport failures, validation errors, and business errors are handled distinctly.
- [ ] No secrets appear in client code, URLs, or query parameters.
- [ ] Auth errors (401/403) are handled distinctly (logout/redirect), not swallowed.
- [ ] Cancellation is wired (AbortController) for every in-flight request.
- [ ] Retry policy is explicit: idempotent calls may retry; non-idempotent POSTs require deliberate policy.
- [ ] Findings are recorded with severity ratings and remediation steps.

## Done-when

- An audit has been completed covering typed contracts, error taxonomy, auth boundaries,
  and cancellation/retry.
- All findings are severity-rated with clear remediation.
- Critical and high findings have been addressed or acknowledged with a documented exception.

## See also

- `skills/api/create-api-service.md` — writing API integration code.
- `skills/api/error-normalization.md` — error taxonomy patterns.
- `skills/api/authentication.md` — authentication implementation.
- `skills/quality/code-review.md` — general code review.
- `skills/quality/security-review.md` — security posture review.
