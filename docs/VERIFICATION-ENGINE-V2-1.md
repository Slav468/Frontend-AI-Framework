# Verification Engine v2.1

v2.1 adds a provider-agnostic LLM Judge and a controlled Verification → Rework loop.

## Flow

```text
Implementation
  ↓
Deterministic Verification
  ↓
FAIL ───────────────→ Rework required
  ↓ PASS
LLM Judge (optional)
  ↓ PASS ───────────→ VERIFIED
  ↓ REWORK
Rework command
  ↓
Verification again
```

## LLM Judge

The judge consumes deterministic evidence, repository facts and a bounded git diff. It returns:

- `PASS` — evidence supports acceptance;
- `REWORK` — a concrete defect should be fixed;
- `INSUFFICIENT_EVIDENCE` — the judge cannot establish correctness.

OpenAI is the first adapter. It uses the Responses API and reads `OPENAI_API_KEY` from the environment; credentials are never stored in memory or result files. The judge is disabled by default.

Enable explicitly with:

```bash
FAIF_JUDGE_MODEL=gpt-5.6-luna node scripts/rework-loop.js --task="Fix login form" --judge --json
```

## Rework loop

FAIF does not modify source code directly. Supply an agent-specific command that receives `{task}` and `{evidence}`:

```bash
node scripts/rework-loop.js \
  --task="Fix login form" \
  --judge \
  --max-attempts=3 \
  --rework-command="YOUR_AGENT_COMMAND --task {task} --evidence '{evidence}'"
```

The loop stops on deterministic verification failure until the supplied rework command succeeds, then verifies again. The maximum number of attempts is bounded by configuration/CLI.

## Safety rules

1. Deterministic FAIL always dominates an LLM PASS.
2. The judge cannot invent repository facts.
3. Missing evidence is not treated as proof of correctness.
4. The loop is bounded; no unbounded self-repair.
5. Provider credentials never enter FAIF memory.
6. FAIF core remains provider-agnostic.

## Verification quality metrics

The runtime now emits deterministic verification-quality metrics per attempt. They summarize gate pass/failure/skip rates, warnings and hard failures, changed-file budget utilization, task-signal status, self-review/judge state, rework execution, evidence completeness, and the final acceptance gate.

Metrics are advisory evidence. They do not override deterministic verification failures.

The same metrics are persisted in runtime state and emitted with `runtime.verification-metrics` so benchmark runs can compare verification quality without parsing human-readable output.
