---
name: Project Analysis
type: workflow
category: analysis
---

# Project Analysis

## When to use

- A task starts on an unfamiliar codebase and the agent must ground every
  later change in real facts, not folder-name assumptions.
- The user asks to "understand the project" before planning features or fixes.

## Category specifics

- Read `package.json`, configs and README first; extract the real stack and
  command surface from disk, not from memory. Record facts with
  `confirmed from:` (context policy).
- Map the actual data flow: where state lives, how API calls are made, how
  routing works — from code, not names.
- Note inconsistencies and technical debt, but do not fix anything unprompted.
- Write the findings into `context/` (or a report) so future tasks reuse them
  instead of re-reading.

## Done-when

- The stack, structure, data flow and the project's own commands are known
  and recorded, with each fact traceable to a file.
