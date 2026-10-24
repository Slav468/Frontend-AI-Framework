---
name: writing-plans
description: Use when you have a spec or requirements for a multi-step task, before touching code
tier: core
tags: []
category: planning
composes: [rules/*/planning.yml]
requires: [rules/*/markdown.yml]
anti-patterns:
  - Do NOT write tasks without clear "done when" criteria — each task must have checkable results
  - Do NOT create tasks that are too large — each task should be the smallest unit with its own test cycle
  - Do NOT skip documenting file responsibilities — map out which files are created/modified before defining tasks
  - Do NOT ignore step granularity — each step should be one action with a checkable result
  - Do NOT ignore DRY and YAGNI — tasks should avoid duplication and not implement what's not needed
---