---
name: Security Policy
description: Never expose secrets or server-only configuration client-side, never treat client checks as authorization, treat external/user data as untrusted, and validate sensitive operations on the server.
tier: extended
tags:
  - security
---

# Security Policy

- Never expose secrets or server-only configuration in client bundles.
- Never treat client-side checks as authorization boundaries.
- Treat external and user-controlled data as untrusted.
- Avoid unsafe HTML injection and unsafe DOM APIs.
- Validate sensitive operations on the server.

Stop and flag requests that weaken an existing security boundary.
