---
name: Grill With Docs
description: Verifies your plan against project documents and code. Finds contradictions and omissions before the AI agent starts work. Pass the skill your plan and project materials. The skill will show where the plan diverges from facts and what's missing in it.
tier: extended
tags:
    - verification
    - plan-review
    - documentation
    - consistency
category: context
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/markdown.yml]
globs:
    - '**/*.{md,txt,ts,tsx}'
alwaysApply: false
anti-patterns:
    - 'Do NOT skip document review — assumptions without verification cause drift.'
    - 'Do NOT accept plan at face value — verify against actual code and docs.'
examples:
    - label: 'Validate multi-stage implementation plan'
      input: 'Plan with 5 tasks for new feature'
      output: 'Contradictions found: Task 3 assumes API that does not exist; Task 5 missing auth integration'
---

# Grill With Docs

## Purpose

Verify a plan against project documents and code to find contradictions, omissions, and factual divergences before implementation begins.

## When To Use

- Before starting long tasks with multiple stages
- When you want to validate your plan against project realities
- Before committing to a complex implementation approach
- When joining a project mid-stream and need to verify existing plans

## Method

1. **Analyze contradictions** — Compare plan against existing project documents and code
2. **Identify omissions** — Point out what's missing from the plan
3. **Find factual divergences** — Show where plan deviates from reality
4. **Assess completeness** — Evaluate if plan has all necessary steps
5. **Retain context** — Store learned context in GLOSSARY.md and ADRs for future reference

## Checkpoints

- Plan is compared against all relevant project documents
- Contradictions are identified and documented
- Omissions are listed with severity
- Factual divergences are flagged with evidence
- Completeness assessment is provided

## Done-when

- All contradictions are documented with file:line references
- Omissions are listed with suggested additions
- Factual divergences are verified against source code
- Plan completeness assessment is delivered
- GLOSSARY.md and ADRs are updated if new facts discovered

## See also

- `skills/behavior/grill-me.md` — Idea validation
- `skills/context/find-skills.md` — Skill discovery
- `skills/context/wayfinder.md` — Codebase navigation
