---
name: Skill: General Debugging Process
description: General Debugging Process — hands-on reference with concrete steps, evidence-first checks and a finish checklist.
tier: core

---

# Skill: General Debugging Process

## When to Use

- A systematic approach to any bug, framework-agnostic.

## Steps

- 1. Reproduce reliably. 2. Isolate the smallest case that still reproduces it. 3. Form a hypothesis. 4. Test the hypothesis with the least invasive check possible (log,
  breakpoint, test). 5. Fix the root cause. 6. Verify the fix and add a regression test.
- Use the debugger/breakpoints over scattered `console.log` when the environment supports it — faster and less noisy.
- When stuck, explain the problem in writing (rubber-duck) before adding more code.
- If the same failure repeats 2–3 times without new evidence, stop guessing and
  escape the loop (see `policies/behavior/escape-the-loop.md`): write the loop
  summary (excluded → established → next strategy class), switch strategy
  class, and if the new class fails once more — escalate to the user via
  `policies/behavior/ask-when-blocked.md`.

## Checklist Before Finishing

- Fix addresses the confirmed root cause, verified by the hypothesis test.
