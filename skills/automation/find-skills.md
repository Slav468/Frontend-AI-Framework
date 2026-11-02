---
name: find-skills
description: Discover and install ready-made AI skills for your task — find the right tool and installation command without knowing the exact skill name upfront.
tier: extended
source: obra/superpowers
license: unknown - verify
modified: 2026-10-31
tags: [automation, discovery, skills, installation]
categories: [automation, workflow]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
    - '**/*.{ts,tsx,jsx,js,css,scss}'
alwaysApply: false
anti-patterns:
    - 'Do NOT guess skill names — always search first when uncertain.'
    - 'Do NOT install skills without verifying their source and maintenance status.'
examples:
    - label: 'Find a skill for browser automation'
      input: 'I need to automate browser interactions'
      output: 'npx skills add https://github.com/vercel-labs/agent-browser --skill agent-browser'
---

# Find Skills

## Purpose

When you don't know the exact skill name but have a task in mind, use this skill to discover ready-made AI skills from the ecosystem.
It searches available skills and provides the exact installation command.

## When To Use

- Starting a new task and unsure which skills exist for it
- Need to automate something but don't know the tool name
- Want to avoid reinventing functionality that already exists as a skill

## Workflow

1. Describe your task in plain language
2. The skill searches the skills registry for matches
3. Returns the skill name, source repository, and exact `npx skills add` command
4. Install and use the discovered skill

## Anti-patterns

- Do NOT guess skill names — always search first when uncertain
- Do NOT install skills without verifying their source and maintenance status
- Do NOT skip the discovery step when entering unfamiliar domains

## Checkpoints

- [ ] Search query is specific enough to return relevant results
- [ ] Returned skill name matches the intended task
- [ ] Installation command is verified and copy-pasteable
- [ ] Skill source is verified (trusted repository, recent activity)
- [ ] Skill metadata (tier, tags, globs) is reviewed for fit

## Done-when

- The discovered skill is installed and importable
- The exact `npx skills add` command works without errors
- Skill applies to the user's file types (globs match)
- No duplicate or more specific skill was missed

## Combines With

- `automation/agent-browser` for browser-based skill discovery
- `automation/skill-creator` for building custom skills when none exist
