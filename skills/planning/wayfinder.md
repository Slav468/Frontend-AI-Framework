---
name: wayfinder
description: Strategic planning navigation — break down complex goals into actionable paths, identify decision points, and create adaptive roadmaps that handle uncertainty.
tier: extended
source: unknown
license: unknown - verify
modified: 2026-10-31
tags: [planning, strategy, roadmap, decision-making, navigation]
categories: [planning, strategy]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
    - '**/*.{ts,tsx,jsx,js,css,scss,md,mdx}'
alwaysApply: false
anti-patterns:
    - 'Do NOT create rigid plans — build in decision points and pivot triggers.'
    - 'Do NOT plan in isolation — involve stakeholders early and often.'
    - 'Do NOT ignore risk — identify, assess, and mitigate explicitly.'
examples:
    - label: 'Navigate from MVP to platform'
      input: 'Build a marketplace: start with single category, expand later'
      output: "Phase 1: Core marketplace (listings, search, payments)\nPhase 2: Seller tools (analytics, bulk ops)\nPhase 3: Multi-category, recommendations\nDecision points: traction metrics, technical debt, team capacity"
---

# Wayfinder (Strategic Planning Navigation)

## Purpose

Navigate complex strategic initiatives by breaking down high-level goals into actionable, sequenced paths.
Identify key decision points, dependencies, and pivot triggers so the plan adapts as reality unfolds.

## When To Use

- Multi-quarter initiatives with uncertainty
- Product strategy requiring phased delivery
- Technical migrations with risk
- Cross-team coordination on shared outcomes

## Wayfinding Process

### 1. Define the Destination (Outcome)

- Clear, measurable outcome (not output)
- Success metrics defined upfront
- Time horizon explicit

### 2. Map the Terrain (Current State)

- Current capabilities and gaps
- Technical debt and constraints
- Team capacity and skills
- Dependencies on other teams/systems

### 3. Identify Possible Paths

- Generate multiple routes to the outcome
- Evaluate: speed, risk, learning value, reversibility
- Choose primary path + alternatives

### 4. Mark Decision Points

- Where new information changes the plan
- Explicit criteria for each decision
- Pivot triggers with measurable thresholds

### 5. Sequence into Phases

- Each phase delivers value independently
- Phase boundaries = decision points
- Minimum viable scope per phase

## Wayfinder Artifact

```markdown
# Initiative: [Name]

## Outcome

[Measurable outcome + deadline]

## Current Position

[Capabilities, gaps, constraints]

## Phases

### Phase 1: [Name] (Weeks 1-4)

- Scope: [What's in/out]
- Success: [Metrics]
- Decision Point: [Criteria to continue/pivot/kill]

### Phase 2: [Name] (Weeks 5-8)

...

## Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation |
| ---- | ---------- | ------ | ---------- |

## Pivot Triggers

- If [metric] < [threshold] by [date] → [alternative action]
```

## Anti-patterns

- Do NOT create rigid plans — build in decision points and pivot triggers
- Do NOT plan in isolation — involve stakeholders early and often
- Do NOT ignore risk — identify, assess, and mitigate explicitly
- Do NOT confuse output (features shipped) with outcome (value delivered)

## Checkpoints

- [ ] Outcome and definition of success are clearly stated
- [ ] Current state is assessed (strengths, gaps, constraints)
- [ ] Alternative paths are identified with tradeoffs (effort, risk, impact)
- [ ] Decision points and exit criteria are explicitly marked
- [ ] First 3 sprints are sequenced with deliverables
- [ ] Dependencies and unknowns are surfaced

## Done-when

- Wayfinder document is complete and reviewed
- Phases are sequenced from MVP to future state
- Risks are mitigated with specific countermeasures
- Stakeholders approve the direction

## Combines With

- `planning/to-spec` for converting phases to specifications
- `planning/to-tickets` for breaking phases into work items
- `planning/grill-me` for stress-testing the plan
- `architecture/migration-plan` for technical migrations
