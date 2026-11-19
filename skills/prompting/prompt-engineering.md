---
name: Prompt Engineering
description: Structure LLM prompts so the model returns predictable, parseable output — role framing, few-shot patterns, deterministic settings, and schema-first output contracts. Use when a feature calls an LLM API or a task asks for prompt work.
tier: extended
tags:
  - prompting
  - ai
category: prompting
allowed-tools: [browser-use, cline]
composes: [rules/*/api.yml]
requires: [rules/*/general.yml]
globs:
  - '**/*.{ts,tsx,js,py,md}'
alwaysApply: false
anti-patterns:
  - 'Do NOT tune temperature to fix a bad prompt — an ambiguous instruction
     fails at every temperature; fix the instruction first.'
  - 'Do NOT parse free-form prose when the consumer needs fields — ask for a
     schema and validate against it.'
  - 'Do NOT ship a prompt without failure cases — test the empty input, the
     adversarial input and the max-length input, not just the happy path.'
examples:
  - label: 'Extract structured fields from free text'
    input: 'Pull vendor, amount and date out of pasted invoices'
    output: 'System role frames the task, one few-shot pair shows the shape,
      output is validated against a JSON schema before it reaches the caller'
  - label: 'Stabilise a flaky generation feature'
    input: 'Summaries differ wildly between identical requests'
    output: 'Deterministic settings, an explicit output contract and refusal
      criteria make the results reproducible'
---

# Prompt Engineering

Turns "it usually works" prompt tweaking into an engineering loop: define the
output contract, frame the role, pin determinism, then test the prompt like
code. Use it whenever a feature calls a completion-style API or a task asks to
improve an existing prompt.

## When To Use

- A feature calls an LLM API (chat, extraction, summarisation, classification)
- An existing prompt is flaky, unparseable or drifts between runs
- Output must be machine-consumed (JSON, fixed sections, tool calls)
- Token cost or latency of a prompt needs to come down
- The prompt must survive a model upgrade without hand-retuning

## Method

1. **Write the output contract first.** Decide the exact shape the caller
   needs (fields, types, refusal behaviour) before writing any instruction.
   The contract drives the prompt, not the other way around.
2. **Frame the role and boundaries in the system part.** One paragraph: what
   the model is, what it must never do, how to refuse. Keep user content out
   of the system part so injections cannot redefine it.
3. **Add few-shot pairs only where the shape is hard to describe.** Two or
   three contrasting pairs (a valid case, an edge case, a refusal) beat a
   long lecture; each pair must differ from the others in the dimension you
   care about.
4. **Pin determinism explicitly.** State the settings per use class:
   extraction and code want deterministic sampling, drafting tolerates
   higher temperature. Record the choice next to the prompt, not in chat.
5. **Validate the output, not the vibes.** Parse against the schema, treat
   parse failure as a retryable error with a bounded retry, and log the raw
   response on failure.
6. **Test the prompt as data.** Cover empty input, adversarial input,
   max-length input and the refusal path; re-run the set on every prompt or
   model change.

## Checkpoints

- [ ] Output contract written before the prompt text and covered by a parser
- [ ] System framing sets role, boundaries and refusal behaviour
- [ ] Sampling settings recorded and justified per use class
- [ ] Few-shot pairs (if any) are few and contrasting, not redundant
- [ ] Failure cases tested: empty, adversarial, max-length, refusal
- [ ] Raw responses logged for the failure path

## Done-when

- Identical input reproduces identical (or schema-valid) output across runs
- Parse failures are bounded, logged and retried — never silently swallowed
- The prompt survives a model bump with changes only to wording, not structure
- Token spend is measured and no instruction can be cut without losing
  behaviour

## See also

- `skills/prompting/llm-streaming.md` — consuming streamed completions
- `skills/api/create-api-service.md` — typed service around an LLM call
