---

tier: extended
description: A skill for find skills.
name: Find Skills
---
-

# Find Skills

## Purpose

Discover and install ready-made AI skills for your task when you don't know which tool or approach to use.

## When To Use

- First step in a new task when you're unsure which skills are available
- When the AI agent can't accomplish something and you need tool guidance
- To discover skills you didn't know existed
- Before building custom solutions that might already exist

## Method

1. **Analyze the task description** — Understand what you're trying to accomplish
2. **Search the skill catalog** — Match needs to the most appropriate existing skills
3. **Provide installation commands** — Show the `npx skills add <skill-name>` command
4. **Guide next steps** — Advise on how to use the suggested skill effectively

## Data Sources

- mattpocock/skills
- vercel-labs/skills
- anthropics/skills
- FAIF built-in skills

## Checkpoints

- Task requirements are clearly understood
- Relevant skills are identified from catalog
- Installation commands are accurate and tested
- Skill compatibility with current project is verified

## Done-when

- Appropriate skill is recommended for the task
- Installation command works without errors
- User can immediately use the suggested skill
- No custom solution was built when existing skill suffices

## See also

- `skills/automation/skill-creator.md` — Create custom skills
- `skills/automation/find-skills.md` — Automation skill discovery
- `skills/context/grill-with-docs.md` — Plan verification
