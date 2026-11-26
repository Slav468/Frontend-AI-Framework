---
name: Skill Contract
description: The canonical shared 8-step process every skills/* file is built on. Skill files are deltas (when to use, category checkpoints, done-when) that reference this contract instead of repeating it.
tags:
  - meta
---

# Skill Contract

The canonical process every `skills/*` file is built on. Skill files are **deltas**:
they state _When to use_, _category checkpoints_, and _done-when_ on top of this
shared contract. They must not repeat the generic steps below.

## When a skill applies

A skill name user (or a trigger) pulls the relevant `skills/*.md`. That file pairs
with this contract plus applicable rules/standards/personas. Load the contract once
and apply the skill's deltas at each step.

## The eight-step process

1. **Inspect** — read the relevant existing implementation, not just a spec. Note
   the real structure and behavior before touching anything. When continuing a
   task, read `context/task-state.md` first if it exists — the checkpoint, not
   your memory, says where things stand
   (`policies/behavior/task-checkpoint.md`).
2. **Identify conventions** — confirm the project rules, standards, personas and
   skills that apply from `triggers/*.yaml` and `context/*.md`. Do not invent them.
3. **Reuse** — find existing components/services/hooks/utils that solve part of the
   problem before writing new code.
4. **Define** — the smallest maintainable change that satisfies the requirement;
   state boundaries (in/out) and edge cases up front. For a task spanning more
   than one reply, start a checkpoint at `context/task-state.md`
   (`policies/behavior/task-checkpoint.md`). If the task is large enough to
   span several milestones, the plan here is a milestone plan, not a single
   end-state description (`policies/behavior/incremental-delivery.md`).
5. **Implement** — write only the required change. Handle loading/empty/error/
   success states and security/accessibility constraints. If a blocking unknown
   arises mid-task (answer changes outcome, destructive action, data you must
   not invent, or request conflicts with evidence) — **stop and ask** instead of
   guessing (see `policies/behavior/ask-when-blocked.md`).
6. **Validate** — run the project's own checks (build/lint/typecheck/test) scoped
   to the change, and confirm the actual behavior the task asked for. If the same
   failure repeats 2–3 times without new evidence, stop guessing and escape the
   loop — write the loop summary (excluded → established → next strategy class)
   and switch strategy or escalate (see
   `policies/behavior/escape-the-loop.md`).
7. **Review** — re-read the diff for duplication, hidden coupling, unnecessary
   complexity, regressions and leftover debug output.
8. **Report** — state what changed, why, how it was verified, and remaining risks
   or assumptions, labeling claims `confirmed` (checked) / `inferred` (derived
   from evidence) / `assumed` (unverified). For debugging tasks the report must
   teach: root cause with evidence, why the fix works, and the recurrence guard
   (see `skills/debugging/debug-explainer.md`) — a silently fixed bug is
   unfinished. Close the checkpoint (`context/task-state.md`) and, if a
   confirmed lesson was learned, record one line in `context/lessons.md`
   (`policies/context/lessons-loop.md`). When logical next steps follow from
   the result, propose 1–3 of them with their benefit — or say "no follow-ups"
   if none do; do not invent filler.

## Hard constraints (apply to every skill)

- Do not invent project conventions, APIs or dependencies.
- Do not rewrite unrelated code.
- Avoid `any` unless explicitly justified and documented.
- Do not silently ignore failures or skip verification.
- Prefer sound existing abstractions over new ones.

## Reflection & responsibility boundaries

A skill is a **delta** over this canonical contract — it adds only what its
frontmatter (`name`, `description`, `tier`, `tags`) declares: _When to use_,
category checkpoints, and _done-when_. It must not repeat the generic steps.

**The skill owns:**

- the capability named in its frontmatter and the checkpoints/done-when it
  adds on top of the contract;

**The skill does not own:**

- project conventions, APIs, dependencies — taken from `triggers/*.yaml`,
  `context/*.md`, `rules/`, `standards/`;
- adjacent domains (accessibility, SEO, performance, security) unless they are
  explicitly part of the skill's description — those are handled by the
  relevant rules and the persona lens;
- resolving a blocking unknown mid-task (answer changes the outcome, a
  destructive action, data you must not invent, or a request conflicts with
  evidence) — stop and ask instead of guessing
  (`policies/behavior/ask-when-blocked.md`).

The "done" boundary is set by the skill's _done-when_ plus step-8 verification,
not by intention alone.

## Edge cases

Enumerate boundary scenarios in **§4 Define** before implementing — not just
the happy path:

- **Empty state** — empty list, missing result, feature disabled;
- **Loading state** — awaiting data, skeleton/spinner, cancelling in-flight
  requests (e.g. `AbortController`);
- **Error state** — network failure, 401/403/422/500, field-level vs form-level
  error mapping;
- **Success state** — confirmation, redirect, cache invalidation, notification;
- **Security** — XSS, CSRF, secrets in code, untrusted input;
- **Accessibility** — keyboard navigation, ARIA, focus management, contrast;
- **Data invariants** — `null`/`undefined`, empty strings, invalid dates,
  race conditions.

If an edge case falls outside the skill's scope, record it as a remaining risk
in the step-8 report rather than silently dropping it.

## Incremental delivery

A task spanning more than one reply is tracked via a checkpoint at
`context/task-state.md` (`policies/behavior/task-checkpoint.md`):

- record intermediate state after each logical block;
- never push half a task to the default branch;
- one branch per task, one commit per part, PR at the end
  (`skills/git/git.md`);

For tasks large enough to span milestones, the plan in §4 is a **milestone
plan**, not a single end-state description
(`policies/behavior/incremental-delivery.md`). Each milestone is verified
separately: build, lint, typecheck, tests.

## Output contract

Report: changes made · important decisions · affected files · verification
performed · remaining risks/assumptions. Never claim completion without
verification (`policies/behavior/verification-before-completion.md`).
