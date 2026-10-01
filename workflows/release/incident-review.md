---
name: Incident Review
type: workflow
category: release
---

# Incident Review

## When to use

- After a production incident (bug, outage, bad deploy) has been resolved; the
  goal is prevention, not blame.

## Category specifics

- Reconstruct the timeline from evidence: what changed, what broke, when it
  was noticed, how it was resolved. No guessing about cause.
- Find the process failure, not just the code failure — was the change tested?
  guarded? monitored? reversible?
- Name the recurrence guard and who owns it; "it was bad luck" is not a
  conclusion.
- Write the lessons into the repo so the same incident type is cheaper next
  time (checklists, tests, monitors).

## Done-when

- The timeline is documented, root causes (technical + process) are stated
  with evidence, and each has an owned recurrence guard.
