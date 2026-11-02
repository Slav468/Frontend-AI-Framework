---
name: teach
description: Teaching and knowledge transfer — structure explanations, create learning materials, and guide others through concepts with appropriate scaffolding and pacing.
tier: extended
source: unknown
license: unknown - verify
modified: 2026-10-31
tags: [teaching, mentoring, documentation, knowledge-transfer, onboarding]
categories: [behavior, learning]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
    - '**/*.{ts,tsx,jsx,js,css,scss,md,mdx}'
alwaysApply: false
anti-patterns:
    - 'Do NOT assume prior knowledge — explicitly state prerequisites.'
    - 'Do NOT overwhelm with detail — layer information progressively.'
    - "Do NOT skip the 'why' — context enables transfer to new situations."
examples:
    - label: 'Onboard a new team member to the codebase'
      input: 'New developer needs to understand the authentication flow'
      output: "1. High-level architecture diagram\n2. Walk through key files with 'why' explanations\n3. Hands-on exercise: add a new auth endpoint\n4. Code review with teaching focus"
---

# Teaching & Knowledge Transfer

## Purpose

Effectively transfer knowledge to others — whether onboarding new team members, creating documentation, mentoring junior developers,
or explaining technical concepts to stakeholders. Good teaching accelerates team capability and reduces knowledge silos.

## When To Use

- Onboarding new team members
- Creating technical documentation or tutorials
- Mentoring junior developers
- Explaining complex systems to non-technical stakeholders
- Writing ADRs (Architecture Decision Records) with context

## Teaching Principles

### 1. Assess the Learner

- What do they already know?
- What's their mental model?
- What's their goal?

### 2. Scaffold Progressively

- **Concrete → Abstract** — Start with examples, then generalize
- **Simple → Complex** — Layer complexity incrementally
- **Guided → Independent** — Fade support as competence grows

### 3. Make Thinking Visible

- Narrate your reasoning process
- Show dead ends and corrections
- Explain _why_, not just _what_ and _how_

### 4. Check for Understanding

- Ask predictive questions: "What happens if...?"
- Have them explain it back
- Give practice exercises with feedback

## Effective Formats

| Format                      | Best For                          |
| --------------------------- | --------------------------------- |
| Live coding + narration     | Process, debugging, workflows     |
| Annotated code walkthroughs | Existing codebase understanding   |
| Interactive exercises       | Skill building, retention         |
| Decision records (ADRs)     | Architectural context, trade-offs |
| Video walkthroughs          | Async learning, reference         |

## Anti-patterns

- Do NOT assume prior knowledge — explicitly state prerequisites
- Do NOT overwhelm with detail — layer information progressively
- Do NOT skip the 'why' — context enables transfer to new situations
- Do NOT lecture without interaction — passive consumption ≠ learning

## Checkpoints

- [ ] Audience knowledge and goals are assessed before teaching
- [ ] Content is scaffolded: concrete → abstract, simple → complex
- [ ] Thinking process is made visible (narrate reasoning, show dead ends)
- [ ] Understanding is checked with predictive questions
- [ ] Practice exercises include feedback
- [ ] 'Why' is explained, not just 'what' and 'how'

## Done-when

- Learner can explain concepts independently
- Knowledge transfer is documented (docs, ADRs, notes)
- Feedback is collected and incorporated for next iteration
- Transfer is measured (not just satisfaction)

## Combines With

- `planning/writing-plans` for structuring learning curricula
- `context/sync` for aligning team knowledge
- `markdown/docs` for creating learning materials
- `behavior/incremental-delivery` for progressive skill building
