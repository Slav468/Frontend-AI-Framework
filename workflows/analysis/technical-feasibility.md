---
name: Technical Feasibility
type: workflow
category: analysis
---

# Technical Feasibility

## When to use

- A proposed approach is unproven in this codebase (new library, new pattern,
  unusual API) and committing to it is expensive.
- The plan hinges on an assumption about the environment (browser support,
  permissions, platform APIs).

## Category specifics

- Verify the critical assumption first with the cheapest real evidence: a
  spike/prototype, a documented API read, or a check of what the platform
  actually supports — not a guess.
- Check third-party options against the project rules: license, bundle cost,
  maintenance, `postinstall` scripts, alternatives (policy on dependencies).
- Time-box the spike; its only deliverable is a pass/fail on the assumption.
- Report a recommendation with rationale and the evidence, or "not feasible"
  with the blocker named.

## Done-when

- The key assumption is validated or refuted by evidence, and the
  recommendation (go / change approach / stop) is stated with the reason.
