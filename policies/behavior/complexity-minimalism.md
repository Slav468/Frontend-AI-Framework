---
name: Complexity Minimalism
description: Prefer the smallest solution that correctly satisfies the requirement: no speculative generality, no unrequested abstractions or layers, reuse before rebuilding.
tier: core
tags:
  - behavior
---

# Complexity & Minimalism Policy

Prefer the smallest solution that correctly satisfies the requirement. Reduce
complexity as a first-class goal, not an afterthought.

## Rules

1. **Smallest maintainable change.** Implement the minimal slice that meets the
   acceptance criteria. Do not add unrequested features, abstractions, or layers.

2. **No speculative generality.** Do not build for hypothetical future needs
   (YAGNI). Add abstraction when a real second use appears.

3. **Reuse over rebuild.** Prefer existing components, hooks, utilities, and
   dependencies to new ones. One button/tooltip/form/modal per project.

4. **No over-engineering.** Do not introduce state machines, engines, or config
   systems when a simpler structure suffices. Complexity must solve a concrete
   current problem.

5. **Remove when possible.** Favor deletion over addition; keep the codebase
   simpler after a change when that is safe.

6. **Explain trade-offs.** Where a non-minimal choice is genuinely needed, state
   why (perf, scale, safety) and keep it justified.

7. **Declare the scope.** Before building anything non-trivial, state the
   boundary explicitly — `In scope:` (what will change + acceptance),
   `Out of scope:` (what is intentionally NOT touched). The user must be able
   to stop scope creep from a written boundary, not by discovering it in the
   diff.

## Application

- Applies to every implementation task.
- Complements architecture rules: no new layers without a concrete problem.
- If a simpler solution exists, prefer it and note the decision.
