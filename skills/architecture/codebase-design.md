---
name: Codebase Design
description: Evaluates the overall architecture of a codebase — module boundaries, dependency direction, layering, and separation of concerns. Identifies architectural issues and suggests improvements for better maintainability.
tier: core
tags:
    - architecture
    - design
    - maintainability
category: architecture
---

# Codebase Design

Evaluate the overall architecture of a codebase — module boundaries, dependency direction,
layering, and separation of concerns — and identify improvements for maintainability.

## When To Use

- Reviewing or refactoring the module structure of an existing codebase.
- Establishing layering rules and dependency direction for a new project.
- Addressing maintainability concerns flagged by code review or technical debt analysis.
- Onboarding into a new codebase and assessing its structural health.
- Planning large-scale refactoring or feature boundaries.

## When NOT To Use

- Component-level design decisions — use `skills/quality/react-review.md`.
- Domain data model design — use `skills/architecture/domain-modeling.md`.
- Dependency version upgrades — use `skills/architecture/dependency-upgrade.md`.
- Splitting an existing component — use `skills/architecture/split-component.md`.
- Extracting a module — use `skills/architecture/extract-module.md`.
- General code quality — use `skills/quality/code-review.md`.

## Method

Follow `skills/CONTRACT.md`. Apply the checkpoints below inside each step as an architectural
audit:

1. **Inspect** the existing module graph — entry points, barrel files, import paths, and
   cross-feature dependencies.
2. **Map** dependency direction — confirm modules only depend downward in the layer graph, no upward
   or lateral leaks.
3. **Evaluate** module boundaries — each module has a clear single responsibility and no orphaned
   or god modules.
4. **Assess** layer separation — presentation, business logic, data, and infrastructure layers are
   distinct and do not bleed into each other.
5. **Report** findings with prioritized improvement suggestions.

## Checkpoints

- [ ] Module boundaries are clear — each module has a single, well-defined responsibility.
- [ ] Dependency direction is acyclic and follows a consistent layering graph (no upward or lateral dependencies).
- [ ] Presentation, business logic, data, and infrastructure concerns are separated into distinct layers.
- [ ] No god modules or orphaned files exist — every module is referenced and cohesive.
- [ ] Shared abstractions are extracted and reused rather than duplicated across modules.
- [ ] Entry points and barrel files re-export only what belongs to the module's public surface.

## Done-when

- An architectural audit has been completed mapping module boundaries and dependency direction.
- High-impact violations (cyclic dependencies, layer bleed, god modules) are identified and prioritized.
- A remediation plan exists for at least the critical and high issues.
- Documentation captures the intended layer graph and module surface contracts.

## See also

- `skills/architecture/domain-modeling.md` — data model design.
- `skills/architecture/scalability-review.md` — scalability assessment.
- `skills/architecture/dependency-review.md` — dependency analysis.
- `skills/quality/code-review.md` — shared code quality review.
- `skills/quality/consistency-review.md` — consistency across the codebase.
