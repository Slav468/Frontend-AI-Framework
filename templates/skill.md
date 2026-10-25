---
name: <Skill Name — Title Case, matches skill focus>
description: <One sentence: what the skill delivers, when to use it, key constraints.
  A second description line (if needed) is indented — never start it with `#`.>
tier: <core|extended>
tags:
  - <domain> # must match a trigger domain: scss, react, nextjs, typescript, javascript, html, ui, api, debugging, performance, testing, security, seo, accessibility, etc.
  - <secondary-domain> # optional second tag (e.g. performance, security, testing)
category: <domain>
allowed-tools: [browser-use, cline]
composes: [rules/*/<domain>.yml]
requires: [rules/*/general.yml]
globs:
  - '**/*.{ts,tsx,jsx,js,css,scss,md,mdx}'
alwaysApply: false
anti-patterns:
  - '<Common mistake to avoid — specific to this skill.>'
  - '<Another common mistake.>'
examples:
  - label: '<Example label>'
    input: '<Typical user request>'
    output: '<Expected result summary>'
---

# <Skill Name>

<One-paragraph purpose statement: what problem this skill solves and why it matters. 2–4 sentences.>

## When To Use

- <Triggering scenario 1 — concrete signal that this skill applies.>
- <Triggering scenario 2.>

## When NOT To Use

- <Case where a sibling skill should be used instead — with a cross-ref.>

## Method

1. <Step 1 — imperative, specific. Reference project conventions/tokens.>
2. <Step 2.>
3. <Step 3.>

```<lang>
// Representative code per the project's conventions
```

## Checkpoints

- <Verifiable statement — how to know each state/step is met.>
- <Second checkpoint.>

## Done-when

- <The measurable completion criteria for the outcome.>
- <Second criteria — verified end-to-end.>

## See also

- <Relative link to related skill/rule: `skills/scss/design-tokens` or `rules/styling/design-tokens.md`.>
