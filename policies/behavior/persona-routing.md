---
name: Persona Routing
description: Personas are the aggregation point between task routing and the skill pool: a trigger selects who handles the task, the persona's primary/adjacent kit declares what it loads, and skills stay a shared pool never locked behind one persona.
tier: core
tags:
  - behavior
  - routing
---

# Persona Routing

Personas are the aggregation point between task routing and the skill pool.
A trigger selects _who_ handles the task; the persona declares _what_ that
role loads. Skills stay a shared pool — never locked behind a persona.

## Binding contract

Every persona (except `personas/README.md`) carries frontmatter:

- `name`, `description` — identity, non-empty.
- `skills:` — **primary kit**: loaded automatically when the persona is
  adopted. This is the persona's guaranteed toolbox.
- `adjacent:` — **on-demand kit**: loaded only when the task crosses into that
  territory. Never auto-loaded (context budget discipline).
- `rules:` — quality-bar references; `sub/*` globs are allowed.
- `standards:` — _(optional)_ verifiable checklists of the domains the persona
  owns; resolve against `standards/`. Absence = the persona does not own a
  checklist domain.
- `behavior:` — _(optional)_ canonical workflow of the role (e.g. the review
  process); resolves against `workflows/`. Absence = no canonical process.

**Ownership principle:** a persona owns what it is accountable for
(`skills`/`rules`/`standards`, optionally `behavior`). `policies/` and
`commands/` are global and never bound to a persona; a missing optional key
means "does not own", never an error.

## Routing rules

1. Trigger match → load the trigger's `include` set **and** the selected
   persona's `skills:` + `rules:` (+ `behavior:` if present).
2. A persona's `adjacent:` entries load when the task actually touches that
   domain; state the reason ("form work → a11y form rules").
3. Cross-domain questions escalate by handover: a persona hands the question
   to another persona (see "Interaction With Other Personas"), pulling in that
   persona's primary kit for the handoff.
4. Multiple personas on one task: merge primary kits and deduplicate; keep the
   total loaded slice within the complexity budget.
5. No trigger matched → default persona `senior-frontend-engineer` and its kit.

## Enforced invariants (CI)

- Every persona binding resolves (`refscheck`).
- Every persona is reachable: some trigger loads it, or it is the documented
  default, or it has a reason in `coverage.js personaAllowlist` (explicit
  invocation only).
- Ownership of a skill by a persona is reported (info), not exclusive: a skill
  may appear in several kits.
