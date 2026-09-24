# Verification Hardening — P3

## Scope

P3 hardens the deterministic Verification → Judge → Rework → Acceptance path without requiring a real coding-agent CLI.

## Verification confidence

`verification-confidence.js` produces a bounded evidence score. It is **not** a probability of correctness. Acceptance requires no deterministic hard failure, no blocking self-review failure, sufficient evidence completeness, and no judge request for rework or insufficient evidence. WARN remains admissible but lowers confidence.

Configuration: `config/verification-confidence-v1.json`.

## Remediation planner

`remediation-plan.js` converts deterministic verification/self-review/judge failures into bounded next actions. It is advisory and never edits source code.

## Runtime acceptance

Runtime acceptance now requires the hardened confidence gate in addition to deterministic verification, self-review and a PASS judge verdict.

## Tests

Regression tests cover deterministic failure rejection, judge rework rejection, complete no-LLM acceptance, remediation planning, and propagation through verification metrics.
