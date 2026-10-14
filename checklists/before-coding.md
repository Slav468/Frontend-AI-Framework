# Checklist: Before Coding

Run through before starting implementation on any non-trivial task
(`skills/CONTRACT.md` steps 1–4).

## Requirement

- [ ] The outcome is stated in one sentence a reviewer could verify.
- [ ] Ambiguities resolved by asking, or explicitly listed as assumptions.
- [ ] Scope boundaries written down: what is explicitly OUT of this change.
- [ ] Acceptance is observable: the states/behaviors that count as "done".

## Context

- [ ] Trigger matched in `triggers/INDEX.md`; its include set actually read.
- [ ] Task checkpoint and relevant `context/*.md` read before implementing
      (`policies/behavior/read-context-before-work.md`); missing files stated.
- [ ] Existing similar code found and inspected — not assumed from the name.
- [ ] Reuse pass done: primitives, hooks, services, utils that solve part of
      the job (`skills/CONTRACT.md` step 3).
- [ ] Project conventions confirmed from `context/*.md`, not invented; gaps
      flagged `needs human` instead of guessed.

## Plan

- [ ] Affected files listed; blast radius estimated (who imports this).
- [ ] Data states designed up front: loading, empty, error, success.
- [ ] Edge cases named: boundary values, long/absent data, concurrent actions.
- [ ] The smallest change that satisfies the requirement is chosen —
      anything larger needs a stated reason.
- [ ] For bug fixes: the bug is reproduced first (see
      `skills/debugging/debug-process`).
