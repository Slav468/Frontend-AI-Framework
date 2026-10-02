---
name: Security Review
type: workflow
category: review
---

# Security Review

## When to use

- Reviewing changes that touch auth, forms, API calls, rendering of user
  content, redirects, uploads, or config/env handling.

## Category specifics

- Threat-model the diff first: map trust boundaries, name the assets, run a
  quick STRIDE lens per boundary (`skills/quality/security-review.md`).
- Trace every untrusted source to its sinks (DOM, URL, query, storage, shell);
  one source→sink path is a finding.
- Assume client-side checks are bypassable; verify the server-side counterpart.
- Rate by impact × reachability; distinguish a real vulnerability from a
  hardening suggestion.

## Done-when

- No unmitigated XSS/authz/secrets issues remain, every source is traced to
  its sinks, and findings are severity-rated with concrete fixes.
