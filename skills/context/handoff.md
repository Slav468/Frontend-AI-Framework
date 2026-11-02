---
name: Handoff
description: Documents and manages task handoffs between AI agents or between human and AI. Ensures context, goals, and requirements are clearly transferred so work can continue seamlessly.
tier: core
tags:
    - handoff
    - delegation
    - context-transfer
category: context
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/markdown.yml]
globs:
    - '**/*.{md,txt}'
alwaysApply: false
anti-patterns:
    - 'Do NOT skip blockers — unresolved issues block the next agent.'
    - 'Do NOT omit decisions — rationale prevents rework.'
    - 'Do NOT hand off without next steps — leaves the receiver stuck.'
examples:
    - label: 'Handoff from Agent A to Agent B'
      input: '3/5 pages implemented, auth integration pending'
      output: 'Handoff doc: progress, blockers (auth), decision (JWT per ADR-003), next steps, references'
---

# Handoff

## Purpose

Ensure seamless task handoffs between AI agents or between human and AI by documenting context, goals, requirements, and decisions clearly.

## When To Use

- Handoff tasks between AI agents in a multi-agent system
- Pass work from human to AI agent (or vice versa)
- Continue work after a break or context switch
- Transfer responsibility for a task or project

## Method

1. **Capture current context** — Document current state, progress, and accomplishments
2. **Record goals and requirements** — Ensure receiver understands what needs to be done
3. **Document blockers and decisions** — Note obstacles and reasoning behind key decisions
4. **Provide next steps** — Clear guidance on what the next agent should work on
5. **Include references** — Link to relevant files, codes, ADRs, and documentation

## Handoff Document Structure

- Current task status and progress
- Completed work and achievements
- Open questions and blockers
- Key decisions and their rationale
- Expected next steps and priorities
- Relevant files, codes, or references

## Checkpoints

- Current status is accurately captured
- Goals and requirements are clearly stated
- Blockers and open questions are listed
- Key decisions with rationale are documented
- Next steps are prioritized and actionable
- References are linked and accessible

## Done-when

- Handoff document with full context transfer is created
- Clear status update for the receiving agent is provided
- Prioritized next steps list is included
- References to relevant documentation or code are linked
- Any pending decisions needing follow-up are noted

## See also

- `skills/context/find-skills.md` — Skill discovery
- `skills/context/wayfinder.md` — Codebase navigation
- `skills/context/to-spec.md` — Requirements to spec
