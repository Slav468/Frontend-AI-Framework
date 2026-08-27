# Workflow: Security Audit

Run when reviewing an app or feature specifically for security issues.

## Steps

- Check input validation/sanitization at every boundary (forms, API, URL params).
- Check authorization is enforced server-side for every protected action.
- Check for secrets exposed in client code or logs.
- Check dependencies for known vulnerabilities (`npm audit` or equivalent).
- Document findings by severity, with concrete remediation steps.
