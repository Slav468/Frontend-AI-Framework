---
name: Research
description: Investigates a topic, technology, or problem and summarizes findings. Helps AI agents gather information from docs, articles, and resources to make informed decisions about implementation approach.
tier: core
tags:
    - research
    - investigation
    - information-gathering
category: context
allowed-tools: [browser-use, cline]
composes: [rules/*/general.yml]
requires: [rules/*/markdown.yml]
globs:
    - '**/*.{md,txt}'
alwaysApply: false
anti-patterns:
    - 'Do NOT rely on single source — cross-reference multiple authoritative sources.'
    - 'Do NOT skip comparison — evaluating alternatives prevents tunnel vision.'
    - 'Do NOT present opinions as facts — cite sources for every claim.'
examples:
    - label: 'State management in React'
      input: 'Compare Context API, Redux, Zustand'
      output: 'Summary: Context (simple, built-in) vs Redux (robust, ecosystem) vs Zustand (lightweight, hooks-based)'
---

# Research

## Purpose

Investigate a topic, technology, or problem and synthesize findings to inform implementation decisions.

## When To Use

- Starting work with an unfamiliar technology or library
- Comparing different approaches to solve a problem
- Gathering information about best practices or patterns
- Before making architectural decisions requiring domain knowledge

## Method

1. **Identify relevant resources** — Search official docs, trusted articles, tutorials, and community resources
2. **Summarize findings** — Provide concise summary of key points, capabilities, and limitations
3. **Compare options** — If applicable, compare different approaches or technologies
4. **Provide implementation guidance** — Suggest how to proceed based on findings

## Output Includes

- Summary of key findings and capabilities
- Comparison of relevant options (if applicable)
- Links to authoritative resources and documentation
- Recommendations for implementation approach
- Known gotchas or limitations to be aware of

## Checkpoints

- Multiple authoritative sources are consulted
- Findings are synthesized, not just listed
- Options are compared with trade-offs
- Recommendations are actionable and specific
- Sources are cited for verification

## Done-when

- Summary of key findings is delivered
- Comparison of options with trade-offs is provided
- Authoritative resource links are included
- Implementation recommendations are specific
- Known limitations and gotchas are documented

## See also

- `skills/context/find-skills.md` — Skill discovery
- `skills/context/to-spec.md` — Requirements to spec
- `skills/context/wayfinder.md` — Codebase navigation
