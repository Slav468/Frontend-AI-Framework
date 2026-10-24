---
name: Anthropic Prompt Engineering
description: Best practices for creating effective prompts with Anthropic Claude models — system prompts, few-shot examples, temperature tuning, and structured output parsing.
tier: core
tags:
  - anthropic
  - ai
  - prompt-engineering
  - typescript
category: anthropic
allowed-tools: [browser-use, cline]
composes: [rules/*/api.yml]
requires: [rules/*/general.yml]
globs:
  - '**/*.{ts,tsx,js,py,md}'
alwaysApply: false
anti-patterns:
  - 'Do NOT use temperature > 1.0 for factual tasks — increases hallucination rate.'
  - 'Do NOT omit system prompts — they anchor model behavior and reduce drift.'
  - 'Do NOT rely on unstructured output — use JSON schemas or structured formats for parsing.'
examples:
  - label: 'Extract structured data from text'
    input: 'Parse invoice data: vendor, amount, date, line items'
    output: 'Prompt with system instruction, few-shot examples, and JSON schema for valid output'
---

# Anthropic Prompt Engineering

## Purpose

Create effective, reliable prompts for Anthropic Claude models that produce consistent, structured, and high-quality outputs.

## When To Use

- Building applications that require natural language understanding
- Designing conversational AI or chatbots
- Extracting structured data from unstructured text
- Reducing token usage and costs through prompt optimization
- Needing consistent, reproducible results across model versions

## Method

### 1. Structure the Prompt

Use a clear hierarchy: system prompt → few-shot examples → user input.

```typescript
interface PromptConfig {
  systemPrompt?: string;
  userPrompt: string;
  fewShots?: Array<{ user: string; assistant: string }>;
  temperature?: number;
  maxTokens?: number;
  stream?: boolean;
}
```

### 2. Apply Few-Shot Patterns

- **Task description** — Complex tasks: "Translate English to French: ..."
- **Input-output pairs** — Clear mappings: `User: Hello → Assistant: Bonjour`
- **Chain-of-thought** — Reasoning tasks: "Let's think step by step:"
- **Constraint listing** — Strict requirements: "Rules: 1. ... 2. ..."

### 3. Tune Temperature

- **0** — Deterministic: Ideal for facts, code
- **0.5** — Balanced: Most use cases
- **1.0** — Creative: Creative writing, brainstorming
- **> 1.0** — Very creative: Rarely needed

### 4. Parse Structured Output

Use JSON schemas or explicit format instructions for reliable parsing.

## Checkpoints

- System prompt is clear and task-focused
- Few-shot examples are relevant and diverse
- Temperature is appropriate for the task
- Max tokens fits expected response length
- Prompt is tested with multiple model versions
- Token usage is monitored and optimized
- Error handling covers common failure modes
- Output parsing handles edge cases
- No `any` types in TypeScript examples

## Done-when

- Prompt produces consistent, high-quality results
- Token usage is optimized for cost
- Error handling works for all edge cases
- Types are explicit, no `any` types
- Accessibility considerations addressed (if UI-exposed)
- Component responsive at breakpoints (320/768/1024/1440)
- No console errors in browser

## See also

- `skills/anthropic/anthropic-streaming.md` — Streaming responses
- `skills/anthropic/anthropic-api-integration.md` — API integration
- `skills/api/create-api-service.md` — Typed API service
