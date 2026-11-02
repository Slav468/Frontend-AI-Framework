---
name: Wayfinder
description: Helps navigate an unfamiliar codebase or project structure. Identifies entry points, key modules, and conventions so the AI agent can quickly understand where to make changes.
tier: extended
tags:
    - navigation
    - code-exploration
    - unfamiliar-codebase
category: context
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/markdown.yml]
globs:
    - '**/*.{ts,tsx,js,json,md}'
alwaysApply: false
anti-patterns:
    - 'Do NOT guess file locations — explore systematically from entry points.'
    - 'Do NOT skip convention documentation — undocumented patterns cause inconsistency.'
    - 'Do NOT assume project structure — every codebase organizes differently.'
examples:
    - label: 'Explore new React TypeScript project'
      input: 'Unfamiliar React project with TypeScript'
      output: 'Map: src/components/, src/hooks/, src/lib/, src/types/, App Router structure, component patterns'
---

# Wayfinder

## Purpose

Navigate an unfamiliar codebase or project structure by identifying entry points, key modules, and conventions.

## When To Use

- Starting work in an unfamiliar repository
- Onboarding to a new codebase
- Before making changes to an existing codebase you're not familiar with
- When you need to quickly understand where to make code changes

## Method

1. **Identify entry points** — Find main files, components, or modules where to start
2. **Map the structure** — Understand overall project organization and architecture
3. **Locate key modules** — Find relevant code responsible for the area to modify
4. **Document conventions** — Capture patterns, styles, and practices used in the codebase

## Output Includes

- Project structure map with key directories and files
- Entry points for different types of modifications (features, bug fixes, refactoring)
- Location of relevant code modules for specific functionality
- Documentation of coding conventions, styling patterns, project-specific practices
- Quick-start guide for new contributors

## Checkpoints

- Project structure is mapped with key directories
- Entry points for different modification types are identified
- Relevant code modules are located
- Conventions and patterns are documented
- Quick-start guide is provided

## Done-when

- Project structure map is created with key directories and files
- Entry points for different modification types are identified
- Relevant code modules are located
- Conventions and patterns are documented
- Quick-start guide for new contributors is provided

## See also

- `skills/context/find-skills.md` — Skill discovery
- `skills/context/to-spec.md` — Requirements to spec
- `skills/architecture/analyze-project.md` — Project analysis
