---
name: Risk Analysis
type: workflow
category: analysis
---

# Risk Analysis

## When to use

- A change touches auth, payments, data migration, third-party deps or any
  shared boundary where failure is expensive.
- Reviewing a plan before execution, to surface what could break.

## Category specifics

- List the ways the change can fail in production, not just "doesn't work":
  security (trust boundaries, secrets), performance (worst-case data volume),
  compatibility (browser/version), data safety (loss, corruption).
- Rate each risk by impact × likelihood; focus on the top few, not an
  exhaustive catalog.
- Map every risk to a mitigation or a deliberate decision to accept it — a
  risk without an owner is a landmine.
- For security, run a quick STRIDE lens over trust boundaries
  (`skills/quality/security-review.md`).

## Done-when

- The top risks are named with impact × likelihood, and each has a mitigation,
  a detection plan, or an explicit "accepted" with rationale.
