---
name: Workflow Contract
description: The canonical shared 7-step process every workflows/* file is built on. Workflow files are deltas (when to use, category specifics, done-when) that reference this contract instead of repeating it.
tags:
  - meta
---

# Workflow Contract

The canonical process every `workflows/*` file is built on. Workflow files are
**deltas**: they state _when to use_, _category specifics_ and _done-when_ on
top of this shared contract. They must not repeat the generic steps below.

## The canonical process

Every workflow (unless a delta overrides it) runs this loop:

1. **Understand** — define goal, scope, constraints and acceptance criteria;
   ask when they are unclear (`policies/context/clarify-policy.md`).
2. **Inspect** — read the relevant existing implementation and project
   patterns, not a spec, so every later decision is grounded.
3. **Plan** — identify affected areas, dependencies and risks; load the
   matching trigger's rules/skills/standards/personas. A task large enough to
   span several sittings gets a milestone plan here, ordered by risk, not a
   single end-state description (`policies/behavior/incremental-delivery.md`).
4. **Execute** — apply the smallest maintainable change; reuse conventions;
   design the failure states; keep the scope tight.
5. **Validate** — run the project's real checks (build/lint/typecheck/test)
   and confirm the actual behavior the task asked for.
6. **Review** — re-read the diff for duplication, hidden coupling,
   regressions, security/A11y/perf traps and leftover debug output.
7. **Report** — state what changed, why, how it was verified and the
   remaining risks. Never claim completion without verification
   (`policies/behavior/verification-before-completion.md`).

## Hard constraints

- Do not invent project conventions, APIs or dependencies.
- Do not rewrite unrelated code.
- Do not silently ignore failures or skip verification.
- Prefer sound existing abstractions over new ones.

## Output contract

Report: changes made · important decisions · affected files · verification
performed · remaining risks/assumptions.

## Delta format

A workflow file is a scenario card that overrides only what its scenario
changes:

- **When to use** — the concrete signs this scenario is the operator.
- **Category specifics** — the steps, checkpoints and traps of THIS workflow.
- **Done-when** — the verifiable finish condition for this scenario.
