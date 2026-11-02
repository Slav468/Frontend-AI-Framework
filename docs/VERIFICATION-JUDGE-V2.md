# Verification Judge v2 — provider contract

The LLM Judge is an optional semantic verification layer. It must consume deterministic evidence rather than replace it.

## Required input

```json
{
    "task": "original user task",
    "diff": "git diff or equivalent",
    "verification": { "status": "PASS", "checks": {} },
    "repository": "verified repository facts"
}
```

## Required output

```json
{
    "verdict": "PASS | REWORK | INSUFFICIENT_EVIDENCE",
    "score": 0,
    "requirements": [],
    "issues": [],
    "reasoning_summary": "short explanation"
}
```

## Provider contract

A provider adapter exposes `judge(input, options) -> normalized result`. FAIF core should not depend on a vendor SDK. The OpenAI adapter uses the Responses API and
`OPENAI_API_KEY`.

## Rules

1. Deterministic failures always dominate an LLM PASS.
2. The judge may request rework, but must not invent repository facts.
3. `INSUFFICIENT_EVIDENCE` is distinct from `REWORK`.
4. Provider integration is adapter-based.
5. Secrets/API keys must never be stored in FAIF memory or verification result files.
6. Diff/context sent to a provider must be bounded.
