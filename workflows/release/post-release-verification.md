---
name: Post Release Verification
type: workflow
category: release
---

# Post Release Verification

## Purpose

Prepare, ship, verify or recover a production change with explicit safety checks.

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
