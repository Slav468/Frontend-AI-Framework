---
name: To Tickets
description: Translates task requirements into issue tracker entries. Creates well-formed bug reports or feature requests with clear descriptions, acceptance criteria, and labels for the project management system.
tier: extended
tags:
    - tickets
    - issue-management
    - project-planning
category: context
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/markdown.yml]
globs:
    - '**/*.{md,txt}'
alwaysApply: false
anti-patterns:
    - 'Do NOT create vague tickets — every ticket must be actionable on its own.'
    - 'Do NOT skip acceptance criteria — untestable tickets cannot be verified.'
    - 'Do NOT omit labels — proper categorization enables filtering and tracking.'
examples:
    - label: 'Dark mode feature ticket'
      input: 'Add dark mode to the application'
      output: 'Issue: description, acceptance criteria (toggles, system preference, no regressions), labels (feature, ui, priority-high)'
---

# To Tickets

## Purpose

Translate task requirements into well-formed issue tracker entries (bug reports or feature requests) with clear descriptions, acceptance criteria, and labels.

## When To Use

- Translating a feature request into a tracked issue
- Creating bug reports with proper structure
- When you need well-formed entries for your project management system
- To ensure issues have complete information for the development team

## Method

1. **Analyze the task** — Understand what needs to be built or fixed
2. **Create issue description** — Write a clear, comprehensive description of the work required
3. **Define acceptance criteria** — Specify conditions that must be met for completion
4. **Assign appropriate labels** — Categorize for easy filtering and tracking

## Output Includes

- Complete issue description with context and background
- Clear acceptance criteria (Given-When-Then format or similar)
- Suggested labels (bug, feature, enhancement, etc.)
- Priority assessment
- Relevant references or links to related work

## Checkpoints

- Issue description is clear and comprehensive
- Acceptance criteria are measurable and testable
- Labels are appropriate for filtering and tracking
- Priority is assessed
- References to related work are included

## Done-when

- Well-structured issue description is created
- Clear acceptance criteria are defined
- Appropriate labels and priority are assigned
- Issue is ready for the development team
- All necessary information is included for implementation

## See also

- `skills/context/to-spec.md` — Requirements to spec
- `skills/planning/writing-plans.md` — Implementation plans
- `skills/context/wayfinder.md` — Codebase navigation
