# Security Review Preflight

`npm run security:review-preflight` verifies that automated security prerequisites are green before a human reviewer performs the security review.

It checks:

- static security audit;
- architecture audit;
- hardening audit;
- regression suite;
- presence of every required human-review checklist section.

The command returns `READY_FOR_HUMAN_REVIEW` when all automated prerequisites pass.

It deliberately does **not** mark the human security review complete.
