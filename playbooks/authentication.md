---
name: Authentication
type: playbook
version: 0.7.0
---

# Authentication

## Purpose

Login, signup, session handling and logout with server-side truth.

## Scenario specifics

- Flows: sign in, sign up, forgot/reset password, log out, session refresh, email verification.
- Session model: httpOnly cookie token (preferred) vs memory + refresh; define expiry and rotation.
- Session state in the client: current user, loading, authenticated/anonymous/unverified.
- Protected routes: server-side guard (middleware) is the gate; client redirect is UX only.
- Error states per flow: invalid credentials, locked account, expired/revoked session, network.

## Common pitfalls

- Auth decisions made twice with contradictory logic (client vs server).
- Token in localStorage readable by XSS; ad-hoc refresh instead of a library.

## Process

Follow the canonical playbook skeleton in `playbooks/README.md` (Discovery → Design → Implementation → Verification → Final Review) and `workflows/feature-development.md` for the step-level process. Apply the scenario specifics above at each step.

## Done-when

- The scenario works end-to-end, follows project architecture, passes the project's validation and has no known blocking regressions.
