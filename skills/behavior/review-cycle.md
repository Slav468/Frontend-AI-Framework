---
name: Code Review Cycle
description: >-
    Run and receive code reviews effectively — small PRs, clear checklists,
    constructive feedback, and fast turnaround — so review never becomes a bottleneck.
tags:
    - behavior
    - review
tier: extended
---

# Code Review Cycle

A code review is a design conversation, not a fault-finding mission. The goal
is to ship correct, maintainable code quickly — small PRs, specific feedback,
and every comment answered — so review never becomes the bottleneck.

## When To Use

- Opening a pull request for a feature, fix, or refactor.
- Reviewing someone else's pull request.
- Review turnaround is slow, or feedback is vague and unactionable.

## When NOT To Use

- Writing or slicing code itself — use `behavior/incremental-delivery.md` for
  slicing, `behavior/test-driven.md` for TDD.
- Git mechanics (branch, rebase, merge, cherry-pick) — use `skills/git/*`.

## Method

### 1. Keep the PR small

One logical change per PR; aim for ≤ ~300 lines of diff where possible.
Describe the **why** in the PR body, not just the what. A large diff is rarely
reviewed thoroughly — it gets rubber-stamped or delayed.

### 2. Self-review before asking others

Run `checklists/before-pr.md` and `checklists/before-commit.md` yourself:
tests pass, lint green, diff read end to end, no secrets or debug leftovers.
A reviewer's time is spent on design and edge cases, not on typos you could
have caught.

### 3. Feedback is specific and actionable

Cite `file:line`, suggest a concrete change, and distinguish **blockers**
(must fix before merge) from **nits** (polite suggestions, can be a follow-up
PR). Avoid "this is confusing" without saying what would be clearer.

### 4. Author replies to every comment

Resolve, fix, or explain — do not leave threads hanging. If you disagree,
explain why and propose an alternative; silence is not consensus.

### 5. Re-verify after changes

After addressing review comments, re-run the project's checks (build, lint,
typecheck, tests) and re-read the final diff before merging.

### Example PR body

```text
## What
Adds email validation to the registration form (fixes #123).

## Why
Users submit malformed emails; the backend rejects them late in the flow.

## Checklist
- [ ] Tests added and passing
- [ ] Self-reviewed against checklists/before-pr.md
- [ ] Docs / README updated (if user-facing)
```

## Checkpoints

- PR touches one logical change; the diff is reviewable in one sitting.
- Self-review completed before requesting review.
- Every review comment has a response (resolved / fixed / explained).
- Turnaround: author answers within one workday; reviewer reviews within one workday.
- Final diff re-read end to end before merge.

## Done-when

- The PR is merged with all review comments addressed, checks green, and the
  change documented if it is user-facing.

## See also

- `behavior/incremental-delivery.md` — slicing work into reviewable PRs.
- `behavior/test-driven.md` — tests as the safety net for review.
- `checklists/before-pr.md` — pre-PR verification gate.
