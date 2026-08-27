---
name: Accessibility Baseline
type: workflow
category: analysis
---

# Accessibility Baseline

## Purpose

Analyze the current state, constraints, risks and relevant project context before implementation.

## When To Use

Use when the task requires this workflow.

## Workflow

### 1. Understand

Define the goal, scope, constraints and success criteria.

### 2. Inspect

Inspect relevant files, architecture, configuration and existing project patterns.

### 3. Plan

Identify affected areas, dependencies, risks, applicable Rules, Standards, Personas and Skills.

### 4. Execute

Apply the smallest maintainable change that satisfies the requirement.

### 5. Validate

Verify functionality, types, lint/build checks and all relevant quality requirements.

### 6. Review

Check the diff for regressions, duplication, unnecessary complexity, security and architecture issues.

### 7. Report

Summarize changes, affected files, decisions, verification and remaining risks.

## Decision Rules

- Reuse sound existing project patterns.
- Do not invent project conventions or APIs.
- Do not add dependencies without justification.
- Do not modify unrelated code.
- Escalate ambiguous architectural decisions instead of guessing.

## Completion Criteria

The requested outcome is implemented and relevant validation has passed.
