---
name: Requesting Code Review
description: Request a focused code review at the right moment with a bounded scope and prepared context, so feedback reaches integration before it is too late.
tier: extended
tags:
    - review
    - code-review
    - workflow
category: quality
---

# Requesting Code Review

A review requested too late or too broadly gets rubber-stamped. Good review
happens early, in small units, with a precisely scoped context so the reviewer
can focus on design and risk instead of reconstructing intent from your session
history.

## When To Use

Mandatory:

- After each discrete task in a multi-step implementation.
- After completing a major feature, before merging.
- Before merge to the base branch.

Valuable but optional:

- When stuck — a fresh reviewer spots blind spots quickly.
- Before refactoring — a baseline check prevents regressions.
- After fixing a complex bug — confirm the fix addresses the root cause.

## When NOT To Use

- You are giving the feedback yourself — use `quality/code-review.md`.
- The change is trivial and already covered by the pre-commit checklist — see
  `behavior/review-cycle.md`.
- You are dispatching a general-purpose agent for a large, multi-domain task —
  use `automation/subagent-driven-development.md`.

## Method

### 1. Bound the change

Capture the exact scope the reviewer should evaluate:

- Base commit: `git merge-base origin/main HEAD`
- Head commit: `git rev-parse HEAD`
- Diff range: base → head

A reviewer should never have to guess what is in scope.

### 2. Prepare the context

For the reviewer (or reviewer subagent), assemble exactly what it needs — never
the whole session history:

- **Description** — one sentence: what was built and why.
- **Requirements** — the acceptance criteria it should satisfy.
- **Scope** — the boundaries; what is deliberately out of scope.

### 3. Dispatch the review

- **Human reviewer** — open the pull request with the context above as the PR
  body and request the designated reviewer.
- **Reviewer subagent** — hand it the bounded scope, the context above, and an
  explicit output contract:

    > Return: strengths, blockers, risks, and a go/no-go assessment.

Do not hand over session history — it pulls the review toward process and away
from the work product.

### 4. Act on feedback

- **Critical** (breaks behavior or security): fix immediately.
- **Important** (real defect or risk): fix before proceeding.
- **Minor** (style, clarity): note and batch; do not block.
- **Disagree:** push back with technical reasoning and evidence — see
  `quality/receiving-code-review.md`.

## Common Mistakes

- Asking for review before your own self-review — wastes the reviewer's time on
  issues you could have caught.
- Handing the reviewer the entire session transcript instead of a bounded spec —
  the review drifts to process, not code.
- Treating reviewer feedback as a mandate without verifying it against the
  codebase.
- Skipping review because the change "feels small" — small changes that land
  wrong are the expensive ones.

## Checkpoints

- The change is bounded by a base/head range, not "the last N commits."
- The reviewer received a description, the requirements, and the scope — not the
  session history.
- Every finding has an outcome: fixed, deferred, or reasoned pushback.

## Done-when

- Review feedback has been addressed (or explicitly deferred) and the green
  state re-verified.
- No critical or important issues remain open.
- The human partner owns the integration decision, not the reviewer.

## See also

- `quality/code-review.md` — what the reviewer checks.
- `behavior/review-cycle.md` — the review conversation and PR hygiene.
- `automation/subagent-driven-development.md` — dispatching focused subagents.
- `quality/test-review.md` — reviewing the tests that guard the change.
- `quality/receiving-code-review.md` — how to absorb the feedback given here.
