---
name: Receiving Code Review
description: Respond to code-review feedback with technical rigor — verify before implementing, ask when unclear, and push back with evidence instead of agreeing blindly.
tier: core
tags:
    - review
    - code-review
    - collaboration
category: quality
---

# Receiving Code Review

Code review is a technical evaluation, not an emotional performance. Your job is
to verify the feedback against the codebase, ask when it is unclear, and respond
with reasoning — implementing only what is sound for this project, not what
sounds agreeable.

## When To Use

- You have received code-review feedback and are about to act on it.
- Feedback seems unclear, technically questionable, or would change behavior the
  reviewer has not actually seen.
- An external reviewer suggests a change you have not yet verified locally.

## When NOT To Use

- You are giving feedback to the reviewer — use `quality/code-review.md`.
- You are structuring the review conversation or slicing the PR — see
  `behavior/review-cycle.md`.

## Method

### 1. Read

Read the feedback completely before reacting. Do not start implementing to make
it go away.

### 2. Understand

Restate the requirement in your own words, or — if it is genuinely ambiguous —
ask. A comment that names one thing but implies another is a trap.

### 3. Verify

Check the claim against the codebase: does the suggested change actually fix the
stated issue, and does it preserve behavior the reviewer did not mention?

### 4. Evaluate

Is the suggestion sound for THIS stack and THIS code? Would it break something,
or fix something that exists?

### 5. Respond

Either implement (with a technical acknowledgment) or push back with reasoning
and evidence. Actions over performative agreement.

### 6. Implement

One item at a time, testing each. Multi-item feedback is a queue, not a batch.

### Handling unclear feedback

If any item is unclear, stop before implementing anything:

- Restate the items you understood.
- Ask for clarification on the rest.
- Implementing only the understood items and deferring the rest is the worst
  outcome — items may be related, and partial work is wasted work.

### Source-specific handling

- **From your human partner:** trusted once you understand it; skip the
  performative agreement, move straight to action or a technical acknowledgment.
- **From external reviewers:** before implementing, confirm the suggestion is
  correct for this codebase, does not break existing behavior, fits the reason
  the current implementation exists, and works across the platforms/versions in
  scope. If it seems wrong, push back with evidence. If you cannot verify it,
  say so and ask for direction. If it conflicts with a prior decision from your
  human partner, surface it first rather than choosing unilaterally.

### The YAGNI check

When a reviewer says "implement it properly," grep the codebase for actual usage
of the code in question. If nothing calls it, raise it: "This endpoint isn't
called — remove it (YAGNI), or is there usage I'm missing?" If it is used,
implement properly.

### Correcting a pushback

If you pushed back and were wrong, state the correction factually and move on:

- Good: "You were right — I checked X and it does Y. Implementing now."
- Avoid: long apologies, defending why you pushed back, over-explaining.

## Common Mistakes

- **Performative agreement** — "You're absolutely right!", "Great point!" —
  these displace the actual work and are an explicit anti-pattern.
- **Implementing before verifying** against the codebase reality.
- **Batching without testing** — implementing several comments then testing once.
- **Assuming the reviewer is always right** without checking scope/context.
- **Partial implementation** — acting only on the understood items and circling
  back for the rest.

## Checkpoints

- Each comment was restated or clarified before any code changed.
- The suggestion was verified against the codebase, not the reviewer's intent.
- Unclear items were held for clarification, not partially implemented.
- A YAGNI check ran on "implement it properly" refactors.
- Pushback, if any, used technical reasoning and evidence, not defensiveness.
- Correct feedback was acknowledged by fixing, not thanking.

## Done-when

- Every review comment has an outcome: implemented, clarified, or reasoned
  pushback — all reflected in the thread.
- Nothing was implemented without verification or against the codebase reality.
- No performative agreement or unverified "proper" refactor landed.

## See also

- `quality/code-review.md` — what the reviewer checks while giving feedback.
- `behavior/review-cycle.md` — the end-to-end review conversation.
- `quality/test-review.md` — judging the tests under review.
- `debugging/root-cause-analysis.md` — when verification reveals a defect.
- `quality/requesting-code-review.md` — the other side: asking for the review.
