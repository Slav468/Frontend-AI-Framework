---
name: prototype
description: Rapid prototyping for validating ideas — build functional prototypes quickly to test concepts, gather feedback, and iterate before committing to production implementation.
tier: extended
source: unknown
license: unknown - verify
modified: 2026-10-31
tags: [prototyping, rapid-development, validation, experimentation]
categories: [automation, development]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
    - '**/*.{ts,tsx,jsx,js,css,scss}'
alwaysApply: false
anti-patterns:
    - 'Do NOT treat prototypes as production code — they lack hardening.'
    - 'Do NOT skip validation — the goal is learning, not just building.'
    - 'Do NOT let prototype scope creep — time-box and define success criteria.'
examples:
    - label: 'Validate a new dashboard concept'
      input: 'Need to test if users understand the new analytics layout'
      output: 'Build interactive Figma prototype → user testing → iterate → then implement'
---

# Rapid Prototyping

## Purpose

Build functional prototypes quickly to validate ideas, test assumptions, and gather user feedback before investing in full
production implementation. Prototypes are disposable learning tools, not production code.

## When To Use

- Exploring new product concepts or features
- Validating UI/UX designs with real users
- Testing technical feasibility of complex interactions
- Stakeholder demos to align on direction

## Workflow

1. **Define the hypothesis** — What specific question does this prototype answer?
2. **Scope ruthlessly** — Build only what's needed to test the hypothesis
3. **Choose the right fidelity** — Paper → Figma → Code → Interactive
4. **Set a timebox** — Typically hours to 1-2 days maximum
5. **Test with users** — Observe, don't just ask
6. **Decide: pivot, persevere, or kill** — Based on evidence

## Prototype Fidelity Levels

| Level               | Tools                    | Best For                         |
| ------------------- | ------------------------ | -------------------------------- |
| Paper               | Pen, sticky notes        | Flow, information architecture   |
| Low-fi digital      | Figma, Sketch            | Layout, navigation, copy         |
| High-fi interactive | Figma prototypes, Framer | Usability, visual design         |
| Coded               | React, HTML/CSS/JS       | Technical feasibility, real data |

## Anti-patterns

- Do NOT treat prototypes as production code — they lack hardening
- Do NOT skip validation — the goal is learning, not just building
- Do NOT let prototype scope creep — time-box and define success criteria
- Do NOT polish — if it looks finished, stakeholders think it IS finished

## Checkpoints

- [ ] Hypothesis is clearly stated and testable
- [ ] Scope is ruthlessly minimal — only what's needed to test the hypothesis
- [ ] Timebox is set and followed (hours to 1–2 days)
- [ ] Users observe the prototype, not just read about it
- [ ] Fidelity level matches the learning objective
- [ ] Prototype is clearly disposable — not mistaken for production

## Done-when

- Prototype directly tests the stated hypothesis
- User feedback is collected and recorded
- Decision is made: pivot, persevere, or kill — with rationale
- Learnings are documented for the production implementation

## Combines With

- `ui/frontend-design` for design direction before prototyping
- `ui/web-artifacts-builder` for rapid coded prototypes
- `planning/to-spec` for converting validated prototypes to specs
- `automation/webapp-testing` for automated prototype validation
