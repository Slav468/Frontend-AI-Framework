---
name: Code Review
type: workflow
category: review
---

# Code Review

## When to use

- Reviewing any changeset before merge: correctness, quality, and the
  project's own standards.

## Category specifics

- Understand the change's intent first (description/issue), then read the diff
  against that intent — a review of unknown intent drifts into grammar.
- Check behavior and state machines, not just style: error paths, edge cases,
  race conditions, dead states.
- Apply the project's review skills for the touched area (quality/*, security,
  performance, a11y) and the UI gate when interfaces change.
- Findings: `file:line`, severity, the user impact, and a fix or a reference
  to the rule/skill. Separate blockers from suggestions.

## Done-when

- Every finding is rated and actionable, blockers are named, and the review
  leaves the author knowing the intent was understood.
