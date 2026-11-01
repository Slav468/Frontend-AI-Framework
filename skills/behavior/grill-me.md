---
name: Grill Me
description: Asks precise questions and validates ideas for weak points. Useful before starting a project when you need to clarify goals, requirements, and risks. Helps
surface unclear requirements, risks, and unnecessary assumptions before investing time and money.
tier: core
tags:
  - planning
  - validation
  - risk-assessment
  - requirements
category: behavior
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/markdown.yml]
globs:
  - '**/*.{md,txt}'
alwaysApply: false
anti-patterns:
  - 'Do NOT accept vague answers — push for specifics on goals, constraints, and success criteria.'
  - 'Do NOT skip risk identification — hidden assumptions cause project failure.'
  - 'Do NOT grill without documenting — capture answers for future reference.'
examples:
  - label: 'Validate a real-time chat app idea'
    input: 'Build a real-time chat application'
    output: 'Clarified: WebSocket vs polling, scalability for concurrent users, auth integration, message persistence'
---

# Grill Me

## Purpose

Validate project ideas, goals, requirements, and risks before starting development. Asks precise questions to surface unclear requirements, risks, and hidden assumptions
early.

## When To Use

- Before starting any new project or major feature
- When you need to clarify project goals and requirements
- To identify potential technical challenges and risks early
- When you want to verify your project vision before investing time and money

## Method

1. **Ask targeted questions** — Interview about project goals, requirements, and potential risks
2. **Identify unclear requirements** — Point out ambiguous or missing requirements that could cause issues later
3. **Assess risks** — Surface potential technical and project risks
4. **Validate vision** — Ensure understanding of the project aligns with reality
5. **Document answers** — Capture clarified requirements, risks, and assumptions for future reference

## Key Question Areas

- **Goals & Success Criteria** — What does "done" look like? How do we measure success?
- **Technical Constraints** — What protocols, platforms, or integrations are required?
- **Scalability & Performance** — What are the expected loads? Any latency requirements?
- **Dependencies & Integrations** — What external systems, APIs, or services are involved?
- **Security & Compliance** — Any data protection, auth, or regulatory requirements?
- **Team & Timeline** — Who builds it? What are the milestones and deadlines?
- **Risks & Assumptions** — What could go wrong? What are we assuming that might be false?

## Checkpoints

- Clear vs. unclear requirements are identified
- Potential technical challenges are surfaced
- Dependencies and integration points are documented
- Success criteria and acceptance metrics are defined
- Hidden assumptions that could cause project failure are exposed
- Project vision validation summary is documented

## Done-when

- List of clarified requirements is documented
- Identified risks and assumptions are recorded
- Suggested next steps or questions to explore are listed
- Project vision validation summary is complete
- Answers are captured for future reference

## See also

- `skills/context/grill-with-docs.md` — Plan verification against docs
- `skills/context/to-spec.md` — Translate requirements to spec
- `skills/planning/writing-plans.md` — Writing implementation plans
- `skills/context/wayfinder.md` — Navigate unfamiliar codebase
