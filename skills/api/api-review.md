---
name: Api Review
description: Review API integration code — typed contracts, error taxonomy, auth/secret boundaries, cancellation and retries — as an audit with severity-rated findings.
tier: core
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