# /security-audit

Run the security review and prioritize trust-boundary and data-handling risks.

## Behavior

- Load **security trigger** (future `security.yaml`): apply `policies/security/*`.
- Skills: `quality/security-review.md`; standards `standards/security/*`.
- Review with focus: trust boundaries (validate external data at runtime),
  secrets handling, XSS, auth/Authz, dependency risk.
- Report prioritized findings + concrete fixes; do not change code unless requested.

## Activated by

- `/security-audit` command; `review.yaml`/keywords.

## Resources

- Skills: `quality/security-review.md`
- Policies: `policies/security/*`
- Standards: `standards/security/*`

## Done-when

- Trust-boundary + data-handling risks prioritized, no unrelated changes.
