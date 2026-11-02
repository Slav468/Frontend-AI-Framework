---
name: skill-creator
description: Create custom AI skills — define skill metadata, write effective prompts, structure workflows, and package skills for reuse and sharing.
tier: extended
source: unknown
license: unknown - verify
modified: 2026-10-31
tags: [skill-creation, ai, automation, prompt-engineering, packaging]
categories: [automation, agent-work]
composes: [rules/design-tokens.yml]
requires: [rules/*/a11y.yml]
globs:
    - '**/*.{ts,tsx,jsx,js,css,scss,md,mdx,yaml,yml}'
alwaysApply: false
anti-patterns:
    - 'Do NOT create skills for one-off tasks — skills should be reusable patterns.'
    - 'Do NOT write vague prompts — specificity enables reliable execution.'
    - 'Do NOT skip testing — validate skill behavior across edge cases.'
examples:
    - label: 'Create a skill for generating API clients'
      input: 'Need a skill that generates typed API clients from OpenAPI specs'
      output: "1. Define skill metadata (name, description, tier, tags)\n2. Write prompt with clear steps and examples\n3. Add anti-patterns and examples\n4. Test with multiple OpenAPI specs\n5. Package and publish"
---

# Skill Creator

## Purpose

Build custom AI skills that capture repeatable patterns, encode best practices, and extend the agent's capabilities.
Skills are reusable, versioned, and shareable across projects and teams.

## When To Use

- Repeating the same multi-step workflow across projects
- Encoding team-specific conventions or patterns
- Wrapping external tools/APIs with a consistent interface
- Sharing expertise across the organization

## Skill Anatomy

### Frontmatter (Required)

```yaml
---
name: skill-name # Kebab-case, unique
description: One-sentence purpose + key value
tier: core | extended # core = always available, extended = specialized
tags: [tag1, tag2, tag3] # Searchable keywords
categories: [cat1, cat2] # Organizational grouping
composes: [rules/...] # Rules this skill composes
requires: [rules/...] # Rules required for execution
globs:
    - '**/*.{ts,tsx}' # File patterns this skill applies to
alwaysApply: false # true = auto-apply, false = explicit invocation
anti-patterns: # Common mistakes to avoid
    - 'Do NOT...'
examples: # Input/output pairs for validation
    - label: 'Description'
      input: 'User request'
      output: 'Expected result'
---
```

### Body (Markdown)

- **Purpose** — What this skill does and when to use it
- **Workflow** — Step-by-step execution process
- **Best Practices** — Patterns that work well
- **Anti-patterns** — Common mistakes (mirrors frontmatter)
- **Combines With** — Related skills for complex workflows
- **Constraints** — Limitations, prerequisites

## Creating a Skill: Step by Step

### 1. Identify the Pattern

- What task repeats?
- What expertise does it capture?
- What variations exist?

### 2. Define the Interface

- What inputs does it need?
- What outputs does it produce?
- What are the success criteria?

### 3. Write the Prompt

- **Be specific** — "Create a React form with validation" not "Make a form"
- **Include examples** — Input/output pairs ground the behavior
- **Structure steps** — Numbered workflow prevents skipping
- **Add guardrails** — Anti-patterns catch common errors

### 4. Test Thoroughly

- Happy path (typical usage)
- Edge cases (missing inputs, invalid data)
- Variations (different frameworks, styles)
- Regression (previous examples still work)

### 5. Package and Share

```bash
npx skills add https://github.com/your-org/skills --skill your-skill
```

## Skill Quality Checklist

- [ ] Clear, one-sentence description
- [ ] Appropriate tier (core vs extended)
- [ ] Relevant tags and categories
- [ ] At least 2 examples (happy path + edge case)
- [ ] 3+ anti-patterns from real experience
- [ ] Tested with at least 3 different inputs
- [ ] Documented combines-with relationships
- [ ] Version pinned in skill-catalog.yaml

## Anti-patterns

- Do NOT create skills for one-off tasks — skills should be reusable patterns
- Do NOT write vague prompts — specificity enables reliable execution
- Do NOT skip testing — validate skill behavior across edge cases
- Do NOT omit anti-patterns — they're the most valuable part
- Do NOT make skills too broad — narrow, composable skills work best

## Checkpoints

- [ ] Skill metadata (name, description, tier, tags) is accurate and complete
- [ ] At least 2 examples provided (happy path + edge case)
- [ ] 3+ anti-patterns from real experience are documented
- [ ] Skill is tested with at least 3 different inputs
- [ ] Combines-with relationships are documented
- [ ] Prompt is specific — not vague or open-ended

## Done-when

- Skill is installable via `npx skills add` without errors
- Skill produces consistent, correct results across test inputs
- Quality checklist items are all satisfied
- Skill passes scan-contract validation

## Combines With

- `automation/find-skills` for discovering existing skills first
- `automation/agent-browser` for skills that need web interaction
- `planning/to-spec` for converting skill concepts to specifications
- `markdown/docs` for documenting skill usage
