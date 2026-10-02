---
name: Repository Secrets Policy
description: Secrets belong in the environment or a secret manager, never in the repository. A committed credential is exposed to everyone who can clone, and rotating it
does not un-clone it.
tier: extended
tags:
  - security
  - secrets
---

# Repository Secrets Policy

The Security Policy governs what a running application may expose to a client.
This policy governs what may be **written down at all**: a secret that reaches
git has left the boundary, because every clone, every fork and every mirror
carries it, and deleting the file in a later commit does not remove it from the
history that already left.

## Never commit a credential

- Private keys of any kind — RSA, EC, OpenSSH, DSA. Not in a test fixture, not
  "temporarily", not under an example name.
- Cloud access keys and tokens: `AKIA…`, `ghp_…`, `sk-…`, service-account JSON.
- Passwords, API keys, tokens and connection strings assigned as a literal.

A literal secret is a defect even when it is a throwaway: the habit is what
leaks the real one, and reviewers cannot tell a throwaway from a live key.

## Where a secret belongs

1. **Environment variable**, supplied by the shell or the CI secret store.
2. **Secret manager** (Vault, AWS/GCP secret store) for anything with a
   rotation schedule.
3. **`.env` on the machine that needs it** — never `.env` in version control.
   A `.gitignore` that excludes `.env` is a safety net, not permission: the file
   is still created locally and still belongs in step 1 or 2.

## If a secret was committed

Removing the line is not remediation; the value is compromised. Revoke and
rotate first, then remove the file. History rewriting is optional and should
follow revocation, never substitute for it.

## Enforcement

`scripts/security-audit.js` scans for private keys, AWS access keys and generic
secret assignments. Every finding it emits is registered in
`config/audit-rules-v1.json` against this file, so a finding names the rule it
violates and `node scripts/policy-index.js` can prove the link still exists.

```txt
node scripts/security-audit.js --json     # what is currently violated
node scripts/policy-index.js              # is every rule still traceable
```
