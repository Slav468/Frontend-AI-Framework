---
name: Skill: General Debugging Process
description: Skill reference for: **Skill: General Debugging Process**.
---

# Skill: General Debugging Process

Skill reference for: **Skill: General Debugging Process**.

## When to Use

- A systematic approach to any bug, framework-agnostic.

## Steps

- 1. Reproduce reliably. 2. Isolate the smallest case that still reproduces it. 3. Form a hypothesis. 4. Test the hypothesis with the least invasive check possible (log, breakpoint, test). 5. Fix the root cause. 6. Verify the fix and add a regression test.
- Use the debugger/breakpoints over scattered `console.log` when the environment supports it — faster and less noisy.
- When stuck, explain the problem in writing (rubber-duck) before adding more code.

## Checklist Before Finishing

- Fix addresses the confirmed root cause, verified by the hypothesis test.
